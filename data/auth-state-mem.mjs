const OTP_CHALLENGE_DURATION_MS = 15 * 60 * 1000 // 5min
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000 // 1day


const sessions = new Map()
const otpRequests = new Map()

function storeOtpRequestChallenge(user, otpCode) {
    otpRequests.set(otpCode, {
        user,
        expireAt: Date.now() + OTP_CHALLENGE_DURATION_MS
    });
}

function consumeOtp(otpCode) {
    const request = getOtpRequest(otpCode);

    if (!request) return undefined
    removeOtpRequestChallenge(otpCode);
    if (request?.expireAt < Date.now()) return undefined

    return request.user;
}

function getOtpRequest(otpCode) {
    return otpRequests.get(otpCode);
}

function removeOtpRequestChallenge(otpCode) {
    otpRequests.delete(otpCode);
}

function storeUserSession(user) {
    const sessionId = crypto.randomUUID();
    const session = {
        userId: user.id,
        expireAt: Date.now() + SESSION_DURATION_MS
    };
    sessions.set(sessionId, session);
    return sessionId;
}

function invalidateUserSession(sessionId) {
    sessions.delete(sessionId);
}

function getSessionById(sessionId) {
    const session = sessions.get(sessionId);
    return session;
}


export default {
    createOtp: storeOtpRequestChallenge,
    consumeOtp,
    createSession: storeUserSession,
    deleteSession: invalidateUserSession,
    getSession: getSessionById
}