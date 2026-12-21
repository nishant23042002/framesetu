import type { MetadataRoute } from "next";
import { isProduction } from "@/config/env";

/**
 * Local and staging builds ask every crawler to stay away. Production hides the private areas
 * (creator, admin, enquiry tracking, sign-in, developer pages). The sitemap line is added in M2b.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isProduction) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/h/", "/api/", "/creator", "/admin", "/dev", "/my-enquiries", "/enquiry", "/sign-in"],
    },
  };
}
