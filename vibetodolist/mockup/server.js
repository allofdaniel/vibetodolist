const path = require("path");
const express = require("express");
const { createMockMiddleware } = require("openapi-mock-express-middleware");
const swaggerUi = require("swagger-ui-express");

const specPath = path.resolve(__dirname, "../swagger/swagger.json");
const swaggerDoc = require(specPath);

const app = express();
app.use("/api", createMockMiddleware({ spec: specPath })); // 목 서버
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDoc)); // Swagger UI

app.listen(3000);