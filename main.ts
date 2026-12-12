// Boost X daily entry: hand in the list of quote posts.
//
// The house reads POSTS.json from this repository and reads the posts
// themselves from X. This program's only job is to prove the list is
// well formed and copy it, byte for byte, into the output directory
// the grader gives us. It runs twice and must write the same bytes
// both times, so nothing here depends on the clock or on randomness.

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";

// One post address: https://x.com/<handle>/status/<digits>, nothing else.
const POST_URL = /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function loadPosts(): string[] {
  const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
    throw new Error('POSTS.json must be an object of the form {"posts": [...]}');
  }
  const posts = (parsed as { posts: unknown }).posts;
  if (!Array.isArray(posts) || posts.some((p) => typeof p !== "string")) {
    throw new Error("POSTS.json posts must be a list of address strings");
  }
  return posts as string[];
}

function checkPosts(posts: string[]): void {
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`expected 1 to 4 posts, found ${posts.length}`);
  }
  const handles = new Set<string>();
  const ids = new Set<string>();
  for (const post of posts) {
    const match = POST_URL.exec(post);
    if (!match) {
      throw new Error(`not an X post address: ${post}`);
    }
    handles.add(match[1].toLowerCase());
    if (ids.has(match[2])) {
      throw new Error(`post listed twice: ${post}`);
    }
    ids.add(match[2]);
  }
  if (handles.size !== 1) {
    throw new Error("every post must come from one X account");
  }
  if (handles.has("makefunai")) {
    throw new Error("posts must be the entrant's own, never @makefunai's");
  }
}

const posts = loadPosts();
checkPosts(posts);

mkdirSync(outDir, { recursive: true });
copyFileSync(join(botDir, "POSTS.json"), join(outDir, "POSTS.json"));

console.log(`handed in ${posts.length} post(s) from @${POST_URL.exec(posts[0])![1]}`);
