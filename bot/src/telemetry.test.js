const assert = require('node:assert/strict');
const { test } = require('node:test');
const { startTelemetry } = require('./telemetry');

test('telemetry remains optional without an OTLP endpoint', async () => {
  const previousEndpoint = process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT;
  delete process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT;

  try {
    const stopTelemetry = await startTelemetry();
    assert.equal(typeof stopTelemetry, 'function');
    await stopTelemetry();
  } finally {
    if (previousEndpoint === undefined) delete process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT;
    else process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT = previousEndpoint;
  }
});
