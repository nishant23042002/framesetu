import { describe, expect, it } from "vitest";
import { embedUrl, parseVideoLink } from "@/lib/creators/video-link";

describe("video links", () => {
  it("reads the common shapes of a YouTube link", () => {
    for (const link of [
      "https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=10s",
      "https://youtu.be/aqz-KE-bpKQ?si=abc",
      "youtube.com/shorts/aqz-KE-bpKQ",
      "https://m.youtube.com/watch?v=aqz-KE-bpKQ",
    ]) {
      expect(parseVideoLink(link)).toEqual({ provider: "youtube", id: "aqz-KE-bpKQ", url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ" });
    }
  });

  it("reads Vimeo and Instagram links", () => {
    expect(parseVideoLink("https://vimeo.com/76979871")?.id).toBe("76979871");
    expect(parseVideoLink("https://player.vimeo.com/video/76979871")?.provider).toBe("vimeo");
    expect(parseVideoLink("https://www.instagram.com/reel/C8abcDEf_12/?igsh=1")?.url).toBe("https://www.instagram.com/reel/C8abcDEf_12/");
  });

  it("refuses everything else", () => {
    for (const link of [
      "",
      "not a link",
      "javascript:alert(1)",
      "https://example.com/watch?v=aqz-KE-bpKQ",
      "https://youtube.com.evil.example/watch?v=aqz-KE-bpKQ",
      "https://youtube.com/watch?v=short",
      "https://youtube.com/@somechannel",
      "https://instagram.com/somebody",
      "https://vimeo.com/channels/staffpicks",
    ]) {
      expect(parseVideoLink(link), link).toBeNull();
    }
  });

  it("builds players only from the provider and the id", () => {
    expect(embedUrl("youtube", "aqz-KE-bpKQ")).toBe("https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?autoplay=1&rel=0");
    expect(embedUrl("instagram", "C8abcDEf_12")).toBeNull();
  });
});
