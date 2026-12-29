/**
 * Parses a User-Agent header into coarse deviceType, os, and browser values.
 * Never returns or stores the full User-Agent string.
 */
export function parseUserAgent(uaHeader = '') {
  const ua = String(uaHeader || '');

  let deviceType = 'desktop';
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    deviceType = 'tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|blackberry|opera mini|iemobile/i.test(ua)) {
    deviceType = 'mobile';
  }

  let os = 'Other';
  if (/windows/i.test(ua)) {
    os = 'Windows';
  } else if (/iphone|ipad|ipod|ios/i.test(ua)) {
    os = 'iOS';
  } else if (/android/i.test(ua)) {
    os = 'Android';
  } else if (/mac os x|macintosh/i.test(ua)) {
    os = 'macOS';
  } else if (/linux/i.test(ua)) {
    os = 'Linux';
  }

  let browser = 'Other';
  if (/edg\//i.test(ua)) {
    browser = 'Edge';
  } else if (/opr\/|opera/i.test(ua)) {
    browser = 'Opera';
  } else if (/chrome\/|crios\//i.test(ua)) {
    browser = 'Chrome';
  } else if (/firefox\/|fxios\//i.test(ua)) {
    browser = 'Firefox';
  } else if (/safari\//i.test(ua)) {
    browser = 'Safari';
  }

  return { deviceType, os, browser };
}
