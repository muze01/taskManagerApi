import { Express } from "express"; 
// import { JwtPayload } from "jsonwebtoken";

declare global {
    namespace Express {
        interface Request {
        user?: string;
        role?: number;
        }
    }
}

// TODO: i KNOW we're extending, but how does it work that when i uncomment jwtpayload it works and breaks when i don't, same with express