# Tugas Week 11 — Unit Testing, Integration Testing, & Code Coverage

**Kelompok:** 6
**Kelas:** B  
**Repository:** https://github.com/Faizaditya-oss/ClassHub_Project

## 1. Unit Testing
Pengujian unit dijalankan menggunakan Vitest pada middleware `validateChatInput` dan controller `chatController` dengan mocking terhadap service eksternal.

(<screenshoots/unit testing.png>)

## 2. Integration Testing
Pengujian integrasi dijalankan menggunakan Vitest dan Supertest untuk menguji alur endpoint `POST /chat/send` (route → middleware → controller → service → response).

(<screenshoots/integration testing.png>)

## 3. Code Coverage
Pengukuran cakupan kode (Statements, Branches, Functions, Lines) menggunakan `@vitest/coverage-v8`.

(<screenshoots/code coverage.png>)