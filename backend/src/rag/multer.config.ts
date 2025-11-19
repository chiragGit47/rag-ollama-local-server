import { diskStorage } from "multer";
import { extname } from "path";
import { v4 as uuid } from "uuid";

export const multerConfig = {
  storage: diskStorage({
    destination: "./uploads/pdf",
    filename: (req, file, cb) => {
      const unique = uuid();
      cb(null, unique + extname(file.originalname));
    },
  }),
};
