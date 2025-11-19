import { diskStorage } from 'multer';
import { v4 as uuid } from 'uuid';
import { extname } from 'path';

export const uploadConfig = {
  storage: diskStorage({
    destination: './uploads',
    filename: (req, file, cb) => {
      const fileExt = extname(file.originalname);
      const filename = `${uuid()}${fileExt}`;
      cb(null, filename);
    },
  }),
};
