import { NodeSDK } from "@opentelemetry/sdk-node";
import { Resource } from "@opentelemetry/resources";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { ExpressInstrumentation } from "@opentelemetry/instrumentation-express";
import { PrismaInstrumentation } from "@prisma/instrumentation";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { RuntimeNodeInstrumentation } from "@opentelemetry/instrumentation-runtime-node";
import { TraceExporter } from "@google-cloud/opentelemetry-cloud-trace-exporter";
import { SpanProcessor, ReadableSpan, BatchSpanProcessor, ConsoleSpanExporter, SimpleSpanProcessor, SpanExporter, ExportResult } from "@opentelemetry/sdk-trace-base";
import { redactPii } from "./utils/pii.js";

export function redactSpan(span: ReadableSpan): ReadableSpan {
  const redactedAttributes = { ...span.attributes };
  const keys = Object.keys(redactedAttributes);
  for (const key of keys) {
    const val = redactedAttributes[key];
    if (typeof val === "string") {
      redactedAttributes[key] = redactPii(val);
    } else if (Array.isArray(val)) {
      redactedAttributes[key] = val.map(item => typeof item === "string" ? redactPii(item) : item) as any;
    }
  }

  const redactedName = span.name ? redactPii(span.name) : span.name;

  return new Proxy(span, {
    get(target, prop, receiver) {
      if (prop === "attributes") {
        return redactedAttributes;
      }
      if (prop === "name") {
        return redactedName;
      }
      return Reflect.get(target, prop, receiver);
    }
  });
}

export class PiiRedactingExporter implements SpanExporter {
  constructor(private delegate: SpanExporter) {}

  export(spans: ReadableSpan[], resultCallback: (result: ExportResult) => void): void {
    const redactedSpans = spans.map(span => redactSpan(span));
    this.delegate.export(redactedSpans, resultCallback);
  }

  shutdown(): Promise<void> {
    return this.delegate.shutdown();
  }

  forceFlush?(): Promise<void> {
    if (this.delegate.forceFlush) {
      return this.delegate.forceFlush();
    }
    return Promise.resolve();
  }
}

const isProduction = process.env.NODE_ENV === "production" || process.env.ENABLE_GCP_TRACE === "true";

const spanProcessors: SpanProcessor[] = [];

if (isProduction) {
  const traceExporter = new TraceExporter();
  const redactingExporter = new PiiRedactingExporter(traceExporter);
  spanProcessors.push(new BatchSpanProcessor(redactingExporter));
} else {
  const consoleExporter = new ConsoleSpanExporter();
  const redactingExporter = new PiiRedactingExporter(consoleExporter);
  spanProcessors.push(new SimpleSpanProcessor(redactingExporter));
}

const sdk = new NodeSDK({
  resource: new Resource({
    [ATTR_SERVICE_NAME]: "express-js-quotes-api",
  }),
  spanProcessors,
  instrumentations: [
    new HttpInstrumentation(),
    new ExpressInstrumentation(),
    new PrismaInstrumentation(),
    new PgInstrumentation({
      enabled: true,
      enhancedDatabaseReporting: true,
      ignoreConnectSpans: true,
    }),
    new RuntimeNodeInstrumentation(),
  ],
});

try {
  sdk.start();
  console.log("Telemetry initialization complete.");
} catch (error) {
  console.error("Error initializing telemetry:", error);
}

// Graceful shutdown
process.on("SIGTERM", () => {
  sdk.shutdown()
    .then(() => console.log("Tracing terminated"))
    .catch((err) => console.error("Error terminating tracing", err));
});
