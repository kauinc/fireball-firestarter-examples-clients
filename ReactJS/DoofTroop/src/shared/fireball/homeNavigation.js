/** QTech requires lobby navigation in the top window; preserve other integrations. */
export function hasHomeDestination(session) {
  if (!session?.extra?.qtechOperatorId) return true
  return validHomeUrl(session.extra.returnUrl ?? session.homeUrl) !== null
}

function validHomeUrl(value) {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

export function navigateHome(fireball, browser = window) {
  const session = fireball.session
  if (session?.extra?.qtechOperatorId) {
    const destination = validHomeUrl(session.extra.returnUrl ?? session.homeUrl)
    if (!destination) return false
    browser.top.location.href = destination
    return true
  }
  fireball.goHomePage()
  return true
}
