const OTP_CHALLENGE_DURATION_MS = 15 * 60 * 1000 // 5min
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000 // 1day


const sessions = new Map()
const otpRequests = new Map()

function storeOtpRequestChallenge(user, otpCode) {
    console.log("Store otpCode", user, otpCode)
    otpRequests.set(otpCode, {
        user,
        expireAt: Date.now() + OTP_CHALLENGE_DURATION_MS
    });
    console.log(otpRequests)
}

function consumeOtp(otpCode) {
    console.log("Consume otpCode", otpCode)
    const request = getOtpRequest(otpCode);
    console.log(otpRequests, request)
    if (!request || request?.expireAt < Date.now()) return false
    
    removeOtpRequestChallenge(otpCode);
    return true;
}

function getOtpRequest(optCode) {
    console.log("Get otpCode", otpCode)
    otpRequests.get(optCode);
}

function removeOtpRequestChallenge(optCode) {
    console.log("Remove otpCode", otpCode)
    otpRequests.delete(optCode);
}

function storeUserSession(user) {
    const sessionId = crypto.randomUUID();
    const session = {
        userId: user.id,
        expireAt: Date.now() + SESSION_DURATION_MS
    };
    sessions.set(sessionId, session);
    console.log("Store session", sessionId, session)
    return sessionId;
}

function invalidateUserSession(sessionId) {
    console.log("Invalidate session", sessionId)
    sessions.delete(sessionId);
}

function getSessionById(sessionId) {
    const session = sessions.get(sessionId);;
    console.log("GET session", sessionId, session)
    return session;
}


export default {
    createOtp: storeOtpRequestChallenge,
    consumeOtp,
    createSession: storeUserSession,
    deleteSession: invalidateUserSession,
    getSession: getSessionById
}