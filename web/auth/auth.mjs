const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/'
};

/**
 * Sets the website authentication cookie on the response.
 * @param {import('express').Request} req - Current request, reserved by the caller-facing signature.
 * @param {import('express').Response} res - Response that receives the cookie.
 * @param {object} session - User record to serialize into the cookie.
 * @returns {Promise<void>} Resolves after the cookie header is set.
 */
export async function setAuthenticationCookies(req, res, session) {
    res.cookie('sessionId', session, {
        ...cookieOptions,
        maxAge: 10 * 60 * 60 * 1000
    })
}

/**
 * Expires the website authentication cookie.
 * @param {import('express').Response} res - Response that receives the clearing header.
 * @returns {void}
 */
export function clearAuthenticationCookies(res) {
    res.clearCookie('sessionId', cookieOptions);
}
