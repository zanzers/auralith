const { WebContentsView } = require("electron");

const PROFILE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;

function validateProfileId(profileId) {
  if (
    typeof profileId !== "string" ||
    !PROFILE_ID_PATTERN.test(profileId)
  ) {
    throw new Error("Invalid browser profile ID.");
  }

  return profileId;
}

function validateUrl(value) {
  if (typeof value !== "string" || value.length > 2048) {
    throw new Error("Invalid website URL.");
  }

  let url;

  try {
    url = new URL(value);
  } catch {
    throw new Error("Invalid website URL.");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS websites are supported.");
  }

  return url.toString();
}

function validateBounds(bounds) {
  const values = ["x", "y", "width", "height"];

  for (const key of values) {
    if (!Number.isFinite(bounds?.[key])) {
      throw new Error(`Invalid browser bounds: ${key}`);
    }
  }

  if (bounds.width < 0 || bounds.height < 0) {
    throw new Error("Browser dimensions cannot be negative.");
  }

  return {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
  };
}

module.exports = {
  WebContentsView,
  validateProfileId,
  validateUrl,
  validateBounds,
};