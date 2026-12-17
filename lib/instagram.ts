const GRAPH_BASE = "https://graph.facebook.com/v21.0";

type GraphErrorPayload = {
  error?: {
    message?: string;
    code?: number;
    error_subcode?: number;
  };
};

type ContainerStatusPayload = GraphErrorPayload & {
  status_code?: "EXPIRED" | "ERROR" | "FINISHED" | "IN_PROGRESS" | "PUBLISHED";
};

function getIgCredentials(): { igUserId: string; accessToken: string } {
  const igUserId = process.env.IG_USER_ID?.trim();
  const accessToken = process.env.IG_ACCESS_TOKEN?.trim();

  if (!igUserId || !accessToken) {
    throw new Error("IG_USER_ID and IG_ACCESS_TOKEN must be configured.");
  }

  return { igUserId, accessToken };
}

async function getFbPageCredentials(): Promise<{
  pageId: string;
  accessToken: string;
}> {
  const pageId = process.env.FB_PAGE_ID?.trim();
  const rawToken =
    process.env.FB_PAGE_ACCESS_TOKEN?.trim() ||
    process.env.IG_ACCESS_TOKEN?.trim();

  if (!pageId || !rawToken) {
    throw new Error(
      "FB_PAGE_ID and FB_PAGE_ACCESS_TOKEN (or IG_ACCESS_TOKEN) must be configured."
    );
  }

  // If rawToken is a User Access Token, exchange it automatically for the Page Access Token
  try {
    const res = await fetch(
      `${GRAPH_BASE}/${pageId}?fields=access_token&access_token=${encodeURIComponent(rawToken)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = (await res.json()) as { access_token?: string };
      if (data.access_token) {
        return { pageId, accessToken: data.access_token };
      }
    }
  } catch {
    // Fallback to rawToken if already a Page Access Token
  }

  return { pageId, accessToken: rawToken };
}

async function graphPost<T extends GraphErrorPayload>(
  path: string,
  params: Record<string, string>
): Promise<T> {
  const res = await fetch(`${GRAPH_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });

  const data = (await res.json()) as T;
  if (!res.ok || data.error) {
    throw new Error(data.error?.message || `Instagram API HTTP ${res.status}`);
  }
  return data;
}

async function waitForContainerReady(
  containerId: string,
  accessToken: string,
  maxWaitMs = 60_000
): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < maxWaitMs) {
    const url = `${GRAPH_BASE}/${containerId}?fields=status_code&access_token=${encodeURIComponent(accessToken)}`;
    const res = await fetch(url);
    const data = (await res.json()) as ContainerStatusPayload;

    if (!res.ok || data.error) {
      throw new Error(data.error?.message || `Status check HTTP ${res.status}`);
    }

    if (data.status_code === "FINISHED" || data.status_code === "PUBLISHED") {
      return;
    }
    if (data.status_code === "ERROR" || data.status_code === "EXPIRED") {
      throw new Error(`Media container failed with status: ${data.status_code}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 2500));
  }

  throw new Error("Timed out waiting for Instagram media container processing.");
}

async function publishContainer(
  igUserId: string,
  creationId: string,
  accessToken: string
): Promise<{ id: string }> {
  return graphPost<{ id: string } & GraphErrorPayload>(
    `/${igUserId}/media_publish`,
    {
      creation_id: creationId,
      access_token: accessToken,
    }
  );
}

export type InstagramUserTag = {
  username: string;
  x?: number;
  y?: number;
};

function formatUserTagsParam(tags?: InstagramUserTag[]): string | undefined {
  if (!tags || tags.length === 0) return undefined;
  const cleaned = tags
    .map((t, idx) => {
      const username = t.username.trim().replace(/^@+/, "");
      if (!username) return null;
      const x =
        typeof t.x === "number" && t.x >= 0 && t.x <= 1
          ? t.x
          : Math.min(0.85, Math.max(0.15, 0.5 + (idx % 2 === 0 ? -0.15 : 0.15) * Math.ceil(idx / 2)));
      const y =
        typeof t.y === "number" && t.y >= 0 && t.y <= 1
          ? t.y
          : Math.min(0.85, Math.max(0.2, 0.5 + idx * 0.08));
      return { username, x, y };
    })
    .filter((v): v is { username: string; x: number; y: number } => v !== null)
    .slice(0, 20);

  return cleaned.length > 0 ? JSON.stringify(cleaned) : undefined;
}

export async function publishInstagramImage(input: {
  imageUrl: string;
  caption?: string;
  userTags?: InstagramUserTag[];
}): Promise<{ mediaId: string; creationId: string }> {
  const { igUserId, accessToken } = getIgCredentials();
  const userTagsJson = formatUserTagsParam(input.userTags);

  const created = await graphPost<{ id: string } & GraphErrorPayload>(
    `/${igUserId}/media`,
    {
      image_url: input.imageUrl,
      ...(input.caption ? { caption: input.caption } : {}),
      ...(userTagsJson ? { user_tags: userTagsJson } : {}),
      access_token: accessToken,
    }
  );

  await waitForContainerReady(created.id, accessToken, 30_000);
  const published = await publishContainer(igUserId, created.id, accessToken);
  return { mediaId: published.id, creationId: created.id };
}

export async function publishInstagramCarousel(input: {
  imageUrls: string[];
  caption?: string;
  slideTags?: InstagramUserTag[][];
}): Promise<{ mediaId: string; creationId: string }> {
  if (input.imageUrls.length < 2 || input.imageUrls.length > 10) {
    throw new Error("Instagram carousel requires between 2 and 10 images.");
  }

  const { igUserId, accessToken } = getIgCredentials();

  const childIds: string[] = [];
  for (let i = 0; i < input.imageUrls.length; i++) {
    const imageUrl = input.imageUrls[i];
    const userTagsJson = formatUserTagsParam(input.slideTags?.[i]);
    const child = await graphPost<{ id: string } & GraphErrorPayload>(
      `/${igUserId}/media`,
      {
        image_url: imageUrl,
        is_carousel_item: "true",
        ...(userTagsJson ? { user_tags: userTagsJson } : {}),
        access_token: accessToken,
      }
    );
    await waitForContainerReady(child.id, accessToken, 30_000);
    childIds.push(child.id);
  }

  const carousel = await graphPost<{ id: string } & GraphErrorPayload>(
    `/${igUserId}/media`,
    {
      media_type: "CAROUSEL",
      children: childIds.join(","),
      ...(input.caption ? { caption: input.caption } : {}),
      access_token: accessToken,
    }
  );

  await waitForContainerReady(carousel.id, accessToken, 30_000);
  const published = await publishContainer(igUserId, carousel.id, accessToken);
  return { mediaId: published.id, creationId: carousel.id };
}

export async function publishInstagramReel(input: {
  videoUrl: string;
  caption?: string;
  coverUrl?: string;
}): Promise<{ mediaId: string; creationId: string }> {
  const { igUserId, accessToken } = getIgCredentials();

  const created = await graphPost<{ id: string } & GraphErrorPayload>(
    `/${igUserId}/media`,
    {
      media_type: "REELS",
      video_url: input.videoUrl,
      ...(input.caption ? { caption: input.caption } : {}),
      ...(input.coverUrl ? { cover_url: input.coverUrl } : {}),
      access_token: accessToken,
    }
  );

  await waitForContainerReady(created.id, accessToken, 240_000);
  const published = await publishContainer(igUserId, created.id, accessToken);
  return { mediaId: published.id, creationId: created.id };
}

export async function publishFacebookPageImage(input: {
  imageUrl: string;
  caption?: string;
}): Promise<{ postId: string }> {
  const { pageId, accessToken } = await getFbPageCredentials();
  const res = await graphPost<{ id: string; post_id?: string } & GraphErrorPayload>(
    `/${pageId}/photos`,
    {
      url: input.imageUrl,
      ...(input.caption ? { message: input.caption } : {}),
      access_token: accessToken,
    }
  );
  return { postId: res.post_id || res.id };
}

export async function publishFacebookPageCarousel(input: {
  imageUrls: string[];
  caption?: string;
}): Promise<{ postId: string }> {
  const { pageId, accessToken } = await getFbPageCredentials();
  const attachedParams: Record<string, string> = {
    ...(input.caption ? { message: input.caption } : {}),
    access_token: accessToken,
  };

  for (let i = 0; i < input.imageUrls.length; i++) {
    const uploaded = await graphPost<{ id: string } & GraphErrorPayload>(
      `/${pageId}/photos`,
      {
        url: input.imageUrls[i],
        published: "false",
        access_token: accessToken,
      }
    );
    attachedParams[`attached_media[${i}]`] = JSON.stringify({
      media_fbid: uploaded.id,
    });
  }

  const res = await graphPost<{ id: string } & GraphErrorPayload>(
    `/${pageId}/feed`,
    attachedParams
  );
  return { postId: res.id };
}

export async function publishFacebookPageVideo(input: {
  videoUrl: string;
  caption?: string;
}): Promise<{ postId: string }> {
  const { pageId, accessToken } = await getFbPageCredentials();
  const res = await graphPost<{ id: string } & GraphErrorPayload>(
    `/${pageId}/videos`,
    {
      file_url: input.videoUrl,
      ...(input.caption ? { description: input.caption } : {}),
      access_token: accessToken,
    }
  );
  return { postId: res.id };
}
