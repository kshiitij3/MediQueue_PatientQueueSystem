// middleware/auth.middleware.js
import jwt from "jsonwebtoken";

export const verifyDoctor = (req, res, next) => {
    try {
        const token = req.headers.authorization;

        if (!token) return res.status(401).json({ message: "No token" });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Invalid token" });
    }
};
