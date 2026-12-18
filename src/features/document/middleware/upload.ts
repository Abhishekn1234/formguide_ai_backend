import multer from "multer";
import { maxUploadBytes } from "../../config/env";

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: maxUploadBytes(),
        files: 1,
    },
});

export const uploadSingleFile = upload.single("file");
