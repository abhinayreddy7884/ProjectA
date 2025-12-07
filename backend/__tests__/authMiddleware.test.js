const protect = require('../middleware/authMiddleware');

const mockRequest = (token) => ({
    headers: {
        authorization:  `Bearer ${token}`
    }
});

const mockResponse = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};
const nextFunction = jest.fn();

describe('Auth middleware', () => {
    it('should return 401 if token is invalid or expired', () => {
        const req = mockRequest('invalid-or-expired-jwt');
        const res = mockResponse();
        protect(req, res, nextFunction);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith({ message: 'Not authorized, token failed' });
            expect(nextFunction).not.toHaveBeenCalled();
        });
        // we would write more tests here for a valid token , etc.
    });


    