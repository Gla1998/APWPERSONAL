export async function setAuthenticationCookies(req, res, user) {
    res.cookie('user', JSON.stringify(user), {
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        httpOnly: true,
        secure: true,
        sameSite: 'Strict'
    })
}