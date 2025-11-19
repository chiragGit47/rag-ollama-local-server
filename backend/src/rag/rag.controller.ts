import {
    Controller,
    Post,
    Get,
    Query,
    UploadedFiles,
    UseInterceptors
  } from '@nestjs/common';
  import { RagService } from './rag.service';
  import { FilesInterceptor } from '@nestjs/platform-express';
  import { multerConfig } from "./multer.config";
  
  @Controller("rag")
  export class RagController {
    constructor(private readonly rag: RagService) {}
  
    @Post("upload-pdfs")
    @UseInterceptors(FilesInterceptor("files", 10, multerConfig))
    async uploadPdfs(@UploadedFiles() files: Express.Multer.File[]) {
      return this.rag.indexMultiplePdfs(files);
    }
  
    @Get("ask")
    async ask(@Query("q") question: string) {
      return this.rag.answer(question);
    }
  }
  