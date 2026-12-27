function rawDataToString(rawData) {
  if (typeof rawData === 'string') {
    return rawData;
  }
  if (Buffer.isBuffer(rawData)) {
    return rawData.toString('utf8');
  }
  if (Array.isArray(rawData)) {
    return Buffer.concat(rawData).toString('utf8');
  }
  if (rawData instanceof ArrayBuffer) {
    return Buffer.from(rawData).toString('utf8');
  }
  return String(rawData);
}

function parseAndValidateMessage(rawData) {
  let parsed;
  try {
    const text = rawDataToString(rawData);
    parsed = JSON.parse(text);
  } catch (error) {
    return {
      valid: false,
      code: 'INVALID_JSON',
      error: 'Incoming WebSocket message must be valid JSON',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      code: 'INVALID_MESSAGE_FORMAT',
      error: 'Message payload must be a JSON object',
    };
  }

  if (typeof parsed.type !== 'string' || parsed.type.trim().length === 0) {
    return {
      valid: false,
      code: 'INVALID_MESSAGE_TYPE',
      error: 'Message must include a non-empty "type" string',
    };
  }

  if (typeof parsed.sender !== 'string' || parsed.sender.trim().length === 0) {
    return {
      valid: false,
      code: 'INVALID_SENDER',
      error: 'Message must include a non-empty "sender" string',
    };
  }

  if (typeof parsed.content !== 'string' || parsed.content.trim().length === 0) {
    return {
      valid: false,
      code: 'INVALID_CONTENT',
      error: 'Message must include a non-empty "content" string',
    };
  }

  return {
    valid: true,
    message: {
      type: parsed.type.trim(),
      sender: parsed.sender.trim(),
      content: parsed.content.trim(),
    },
  };
}

module.exports = {
  rawDataToString,
  parseAndValidateMessage,
};
