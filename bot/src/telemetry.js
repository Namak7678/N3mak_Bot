const { NodeSDK } = require('@opentelemetry/sdk-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');

async function startTelemetry() {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT?.trim();
  if (!endpoint) return async () => {};

  process.env.OTEL_SERVICE_NAME ||= 'n3mak-telegram-bot';
  let sdk;

  try {
    sdk = new NodeSDK({
      traceExporter: new OTLPTraceExporter({ url: endpoint }),
    });
    await sdk.start();
    console.log('[telemetry] OpenTelemetry enabled');
  } catch (error) {
    console.error('[telemetry] failed to start:', error instanceof Error ? error.name : 'UnknownError');
    if (sdk) {
      try {
        await sdk.shutdown();
      } catch (shutdownError) {
        console.error('[telemetry] startup cleanup failed:', shutdownError instanceof Error ? shutdownError.name : 'UnknownError');
      }
    }
    return async () => {};
  }

  return () => sdk ? sdk.shutdown() : Promise.resolve();
}

module.exports = { startTelemetry };
