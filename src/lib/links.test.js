import assert from "node:assert/strict";
import test from "node:test";
import { parseLinkDestinations } from "./links.js";

const appStore = "https://apps.apple.com/us/app/id123456789";
const googlePlay = "https://play.google.com/store/apps/details?id=com.example.app";
const website = "https://example.com/download";

function readDestinations(form) {
  return parseLinkDestinations({ iosUrl: "", androidUrl: "", fallbackUrl: "", ...form });
}

test("an App Store link can be saved without another store or website", () => {
  const result = readDestinations({ iosUrl: appStore.replace("https://", "") });
  assert.deepEqual(result.inputs, { iosUrl: appStore, androidUrl: "", fallbackUrl: "" });
  assert.deepEqual(result.destinations, { iosUrl: appStore, androidUrl: appStore, fallbackUrl: appStore });
});

test("a Google Play link can be saved without another store or website", () => {
  assert.deepEqual(readDestinations({ androidUrl: googlePlay }).destinations, {
    iosUrl: googlePlay,
    androidUrl: googlePlay,
    fallbackUrl: googlePlay,
  });
});

test("the website covers devices without a store link", () => {
  assert.deepEqual(readDestinations({ androidUrl: googlePlay, fallbackUrl: website }).destinations, {
    iosUrl: website,
    androidUrl: googlePlay,
    fallbackUrl: website,
  });
});

test("each configured store is preserved, and App Store is the default fallback", () => {
  const stores = { iosUrl: appStore, androidUrl: googlePlay };
  assert.deepEqual(readDestinations(stores).destinations, { ...stores, fallbackUrl: appStore });
  assert.deepEqual(readDestinations({ ...stores, fallbackUrl: website }).destinations, {
    ...stores,
    fallbackUrl: website,
  });
});

test("at least one store is required and invalid optional URLs cannot be saved", () => {
  assert.deepEqual(readDestinations({ fallbackUrl: website }), { error: "link/store-required" });
  for (const invalidUrl of ["not a url", "ftp://example.com", "https:/example.com"]) {
    assert.deepEqual(readDestinations({ iosUrl: appStore, fallbackUrl: invalidUrl }), {
      error: "link/destinations-invalid",
    });
  }
});
