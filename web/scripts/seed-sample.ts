/**
 * pnpm db:sample
 *
 * Fills one placeholder creator, "Sahyadri Frames" from the demo data, with everything a creator page can show:
 * about, areas, experience, gear, courses, packages, drawn pictures, a logo, a cover and three video links.
 * The other demo creators get three drawn pictures and their styles, so lists of creators are not bare.
 * It only ever touches rows flagged as demo, refuses a production database, and is safe to run again.
 * `pnpm db:purge-demo` removes the creator with the rest of the demo data.
 *
 * The videos are Blender Foundation open movies (CC BY), linked and credited, not copied.
 */
import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";
import sharp from "sharp";
import { sampleLogo, samplePhotos, samplePosters, type Scene } from "./sample-art";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are needed (web/.env.local). Run `pnpm dev:setup`.");
  process.exit(1);
}
const host = new URL(url).hostname;
if (!["localhost", "127.0.0.1", "::1"].includes(host) && !process.argv.includes("--yes")) {
  console.error(`This would add sample content on ${host}, not on this computer. Run again with --yes if that is what you want.`);
  process.exit(1);
}

const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const CREATOR = "de000000-0000-4000-9000-000000000001";
const id = (group: number, i: number) => `5a000000-0000-4000-800${group}-${String(i).padStart(12, "0")}`;

function must<T>(result: { data: T; error: { message: string } | null }, what: string): T {
  if (result.error) {
    console.error(`${what} failed: ${result.error.message}`);
    process.exit(1);
  }
  return result.data;
}

async function put(path: string, bytes: Buffer) {
  must(await db.storage.from("portfolio-public").upload(path, bytes, { contentType: "image/webp", upsert: true }), `Uploading ${path}`);
  return path;
}

/** The website copies of one drawing, stored the way an uploaded photo is. */
async function copies(itemId: string, scene: Scene, sizes: [string, number][], owner = CREATOR) {
  const png = await sharp(Buffer.from(scene.svg)).png().toBuffer();
  const variants: Record<string, string> = {};
  for (const [name, width] of sizes) {
    const out = await sharp(png).resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    variants[name] = await put(`${owner}/${itemId}/${name}.webp`, out);
  }
  const blur = await sharp(png).resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
  return { variants, blur: `data:image/webp;base64,${blur.toString("base64")}` };
}

async function main() {
  const environment = must(await db.rpc("app_env"), "Reading which environment this is") as string;
  if (environment === "production") {
    console.error("Refusing to add sample content: this database is production.");
    process.exit(1);
  }
  const creator = must(await db.from("creators").select("id, is_demo, business_name").eq("id", CREATOR).maybeSingle(), "Finding the sample creator") as { is_demo: boolean } | null;
  if (!creator?.is_demo) {
    console.error("The demo creator is not there. Load supabase/seed/demo/01_demo_accounts_and_creators.sql first.");
    process.exit(1);
  }

  const taxonomy = {
    services: must(await db.from("services").select("id, slug"), "Reading services") as { id: string; slug: string }[],
    locations: must(await db.from("locations").select("id, slug"), "Reading places") as { id: string; slug: string }[],
  };

  // ---- photos ----
  const photos = samplePhotos();
  for (const [i, scene] of photos.entries()) {
    const itemId = id(1, i + 1);
    const { variants, blur } = await copies(itemId, scene, [["thumb", 480], ["medium", 960], ["large", 1600]]);
    must(
      await db.from("portfolio_items").upsert({
        id: itemId,
        creator_id: CREATOR,
        kind: "image",
        variants,
        width: scene.width,
        height: scene.height,
        blur_data_url: blur,
        alt_text: scene.alt,
        moderation_status: "approved",
        sort: i + 1,
      }),
      `Saving photo ${scene.key}`,
    );
  }

  // ---- videos ----
  const videos = [
    { video: "aqz-KE-bpKQ", title: "Sample film: Big Buck Bunny (Blender Foundation, CC BY)" },
    { video: "eRsGyueVLvQ", title: "Sample film: Sintel (Blender Foundation, CC BY)" },
    { video: "R6MlUcmOul8", title: "Sample film: Tears of Steel (Blender Foundation, CC BY)" },
  ];
  const posters = samplePosters();
  for (const [i, v] of videos.entries()) {
    const itemId = id(3, i + 1);
    const { variants, blur } = await copies(itemId, posters[i]!, [["thumb", 480], ["medium", 960]]);
    must(
      await db.from("portfolio_items").upsert({
        id: itemId,
        creator_id: CREATOR,
        kind: "video",
        video_provider: "youtube",
        video_id: v.video,
        video_url: `https://www.youtube.com/watch?v=${v.video}`,
        variants,
        width: 960,
        height: 540,
        blur_data_url: blur,
        alt_text: v.title,
        moderation_status: "approved",
        sort: photos.length + i + 1,
      }),
      `Saving video ${i + 1}`,
    );
  }

  // ---- packages ----
  const packages = [
    {
      name: "Half day",
      description: "For an engagement, a baby shower or a house function.",
      price_minor: 15_000_00,
      duration_minutes: 240,
      travel_fee_minor: null,
      inclusions: ["1 photographer", "About 200 edited photos", "Private online gallery", "Delivery in 15 days"],
    },
    {
      name: "Wedding day",
      description: "The whole day, from the morning rituals to the reception.",
      price_minor: 30_000_00,
      duration_minutes: 600,
      travel_fee_minor: 1_500_00,
      inclusions: ["2 photographers", "About 500 edited photos", "Highlight film of 3 to 4 minutes", "Delivery in 30 days"],
    },
    {
      name: "Two days with film and album",
      description: "Haldi, wedding and reception, with a longer film and a printed album.",
      price_minor: 65_000_00,
      duration_minutes: 1200,
      travel_fee_minor: 1_500_00,
      inclusions: ["2 photographers and 1 videographer", "About 900 edited photos", "Wedding film of 20 minutes", "One printed album", "Delivery in 45 days"],
    },
  ];
  for (const [i, p] of packages.entries()) {
    must(await db.from("packages").upsert({ id: id(2, i + 1), creator_id: CREATOR, sort: i, active: true, ...p }), `Saving package ${p.name}`);
  }

  // ---- logo ----
  const logoPath = `logos/${CREATOR}-sample.webp`;
  await put(logoPath, await sharp(Buffer.from(sampleLogo())).resize(512, 512).webp({ quality: 86 }).toBuffer());

  // ---- services and places ----
  const serviceRows = (
    [
      ["wedding-photography", 30_000],
      ["candid-photography", 15_000],
      ["pre-wedding-photography", 18_000],
      ["maternity-and-baby", 9_000],
      ["event-photography", 8_000],
    ] as const
  ).flatMap(([slug, rupees]) => {
    const service = taxonomy.services.find((s) => s.slug === slug);
    return service ? [{ creator_id: CREATOR, service_id: service.id, from_price_minor: rupees * 100 }] : [];
  });
  must(await db.from("creator_services").upsert(serviceRows, { onConflict: "creator_id,service_id" }), "Saving services");

  const areaRows = ["alibag", "roha", "pen", "panvel", "mumbai"].flatMap((slug, i) => {
    const place = taxonomy.locations.find((l) => l.slug === slug);
    return place ? [{ creator_id: CREATOR, location_id: place.id, is_primary: i === 0 }] : [];
  });
  must(await db.from("creator_areas").upsert(areaRows, { onConflict: "creator_id,location_id" }), "Saving places");

  // ---- the profile itself ----
  const about =
    "I photograph weddings and family days the way they feel: the quiet moments, the big laughs and everyone in the frame. " +
    "I am based in Alibag and travel across Raigad and to Mumbai. This is a made-up profile that shows how a creator page works.";
  must(
    await db
      .from("creators")
      .update({
        tagline: "Candid weddings and baby showers",
        about,
        experience_years: new Date().getFullYear() - 2021,
        languages: ["mr", "hi", "en"],
        logo_path: logoPath,
        cover_item_id: id(1, 1),
        paused_at: null,
        public_details: {
          about: {
            en: about,
            mr: "लग्न आणि घरचे सोहळे जसे अनुभवले जातात तसेच मी टिपतो: शांत क्षण, मनमोकळं हसू आणि सगळं कुटुंब. ही पान कसं दिसतं ते दाखवणारी काल्पनिक माहिती आहे.",
          },
          story: "I started with a borrowed camera at a cousin's wedding in Roha. The family still keeps those photos by the door.",
          bases: ["Alibag", "Roha"],
          areas: ["D:Raigad", "D:Mumbai", "T:Lonavala"],
          since: "2021",
          price: { text: "15000", unit: "per event", quoteOnly: false },
          team: "3",
          gear: {
            cameras: ["Sony A7 IV", "Sony A7 III"],
            lenses: ["Sigma 35mm f1.4", "Sigma 85mm f1.4", "Sony 24-70mm f2.8"],
            lights: ["Godox AD200", "Godox V1 flash"],
          },
          styles: ["Candid", "Traditional", "Cinematic"],
          teaches: true,
          teachNote: "Small weekend batches in Alibag for people who want to start photographing family events.",
          courses: [
            { id: "c1", name: "Camera basics", length: "2 Sundays", fee: "Rs 3,500" },
            { id: "c2", name: "Photographing a wedding day", length: "4 Sundays", fee: "Rs 9,000" },
          ],
          instagram: "sample.sahyadri.frames",
          youtube: "",
          facebook: "",
        },
      })
      .eq("id", CREATOR),
    "Saving the profile",
  );
  // Changing the logo clears the team's check, so it is marked as checked afterwards.
  must(await db.from("creators").update({ logo_reviewed_at: new Date().toISOString() }).eq("id", CREATOR), "Marking the logo as checked");

  const others = await fillOthers(photos);

  console.log(`Sample creator filled: ${photos.length} photos, ${videos.length} videos, ${packages.length} packages.`);
  console.log(`${others} other demo creators now have three drawn pictures and their styles.`);
  console.log("See it at /creators/alibag/sahyadri-frames");
}

/**
 * The other demo creators get just enough to look like a listing: three drawn pictures, a cover and styles.
 * Only rows flagged as demo are touched.
 */
async function fillOthers(scenes: Scene[]) {
  const pool: Record<string, { pictures: string[]; styles: string[] }> = {
    photography: { pictures: ["monsoon", "cradle", "diyas", "hills", "mandap"], styles: ["Candid", "Traditional", "Editorial", "Natural"] },
    "films-and-videography": { pictures: ["beach", "confetti", "lanterns", "hills"], styles: ["Cinematic", "Creative", "Luxury"] },
    "beauty-and-makeup": { pictures: ["mehendi", "garlands", "rangoli", "mandap"], styles: ["HD Bridal", "Traditional Bridal", "Natural Makeup", "Glam Makeup"] },
    "salon-and-beauty": { pictures: ["rangoli", "monsoon", "garlands", "mehendi"], styles: ["Natural", "Minimal", "Luxury"] },
  };
  const rows = must(
    await db.from("creators").select("id, public_details, experience_years, creator_categories(categories(slug)), creator_areas(is_primary, locations(name))").eq("is_demo", true).eq("status", "approved").neq("id", CREATOR).order("id"),
    "Finding the other demo creators",
  ) as unknown as {
    id: string;
    public_details: Record<string, unknown> | null;
    experience_years: number | null;
    creator_categories: { categories: { slug: string } | null }[];
    creator_areas: { is_primary: boolean; locations: { name: Record<string, string> } | null }[];
  }[];

  let filled = 0;
  for (const [index, row] of rows.entries()) {
    const kind = pool[row.creator_categories[0]?.categories?.slug ?? ""];
    const number = Number(row.id.slice(-12));
    if (!kind || !row.id.startsWith("de000000-") || !number) continue;
    for (let i = 0; i < 3; i++) {
      const key = kind.pictures[(index + i) % kind.pictures.length]!;
      const scene = scenes.find((x) => x.key === key)!;
      const itemId = id(1, number * 100 + i + 1);
      const { variants, blur } = await copies(itemId, scene, [["thumb", 480], ["medium", 960], ["large", 1600]], row.id);
      must(
        await db.from("portfolio_items").upsert({
          id: itemId,
          creator_id: row.id,
          kind: "image",
          variants,
          width: scene.width,
          height: scene.height,
          blur_data_url: blur,
          alt_text: scene.alt,
          moderation_status: "approved",
          sort: i + 1,
        }),
        `Saving a picture for demo creator ${number}`,
      );
    }
    const town = row.creator_areas.find((a) => a.is_primary)?.locations?.name.en;
    must(
      await db
        .from("creators")
        .update({
          cover_item_id: id(1, number * 100 + 1),
          public_details: {
            ...(row.public_details ?? {}),
            styles: [kind.styles[index % kind.styles.length], kind.styles[(index + 1) % kind.styles.length]],
            ...(town ? { bases: [town], areas: [`T:${town}`] } : {}),
          },
        })
        .eq("id", row.id),
      `Saving demo creator ${number}`,
    );
    filled++;
  }
  return filled;
}

void main();
