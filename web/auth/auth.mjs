const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/'
};

export async function setAuthenticationCookies(req, res, user) {
    res.cookie('user', JSON.stringify(user), {
        ...cookieOptions,
        maxAge: 10 * 60 * 60 * 1000
    })
}

export function clearAuthenticationCookies(res) {
    res.clearCookie('user', cookieOptions);
}
