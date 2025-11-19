import { Injectable, OnModuleInit } from '@nestjs/common';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { Ollama } from '@langchain/ollama';
import { OllamaEmbeddings } from '@langchain/community/embeddings/ollama';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { RunnableSequence } from '@langchain/core/runnables';
import { extractPdfText } from "./pdf.utils";
import * as fs from "fs";
import * as path from "path";

@Injectable()
export class RagService implements OnModuleInit {
  private store: MemoryVectorStore;
  private embeddings: OllamaEmbeddings;
  private llm: Ollama;

  constructor() {
    // LOCAL embeddings (no HF)
    this.embeddings = new OllamaEmbeddings({
      model: process.env.OLLAMA_EMBED ?? 'nomic-embed-text',
    });

    // LOCAL LLM (DeepSeek-R1)
    this.llm = new Ollama({
      model: process.env.OLLAMA_MODEL ?? 'deepseek-r1',
      temperature: 0.2,
    });
  }

  async onModuleInit() {
    this.store = new MemoryVectorStore(this.embeddings);
  }

  async indexText(id: string, text: string) {
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 800,
      chunkOverlap: 200,
    });

    const chunks = await splitter.splitText(text);
    console.log("Number of chunks:", chunks.length);

    console.log("First chunk preview:", chunks[0]?.slice(0, 200));

    await this.store.addDocuments(
      chunks.map((c, i) => ({
        id: `${id}-${i}`,
        pageContent: c,
        metadata: { source: id },
      })),
    );

    return { message: 'Indexed successfully', chunks: chunks.length };
  }

  
  async answer(question: string) {
    const retriever = this.store.asRetriever(5);
  
    const prompt = ChatPromptTemplate.fromTemplate(`
  Use ONLY the context to answer. If answer not found, say:
  "I don't know based on the given context."
  
  Context:
  {context}
  
  Question:
  {question}
  
  Answer:
  `);
  
    const chain = RunnableSequence.from([
      {
        question: (i) => i.question,
        context: async (i) => {
          const docs = await retriever.getRelevantDocuments(i.question);
          return docs.map((d) => d.pageContent).join("\n\n");
        },
      },
      prompt,
      async (input: any) => await this.llm.invoke(input),
    ]);
  
    const raw = await chain.invoke({ question });

// CLEAN DEEPSEEK THINKING
let cleaned = raw
  .replace(/<think>[\s\S]*?<\/think>/g, "")
  .replace(/<response>/g, "")
  .replace(/<\/response>/g, "");

  console.log("User question:", question);
const docs = await retriever.getRelevantDocuments(question);
console.log("Documents retrieved:", docs.length);
console.log("First doc preview:", docs[0]?.pageContent.slice(0, 200));


return { answer: cleaned.trim() };

  }
  
  async indexMultiplePdfs(files: Express.Multer.File[]) {
    let totalChunks = 0;
  
    for (const file of files) {
      console.log("PDF PATH:", file.path);
  
      const text = await extractPdfText(file.path);
  
      console.log("Extracted text length:", text.length);
  
      const docId = file.originalname;
  
      const result = await this.indexText(docId, text);
      totalChunks += result.chunks;
    }
  
    return {
      message: "All PDFs indexed successfully",
      totalChunks
    };
  }
  
  

}
