import { allowedOrigins } from "./allowedOrigins";
import { CorsOptions } from "cors";

export const corsOptions: CorsOptions = {
    origin(requestOrigin, callback) {
        if (!requestOrigin || allowedOrigins.includes(requestOrigin)) {
            callback(null, true);
        } else {
            callback(new Error('Not Allowed By CORS'));
        }
    },
    credentials: true
}