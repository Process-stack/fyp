export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status =
    Number(error.status) ||
    (error.name === "MulterError" ? (error.code === "LIMIT_FILE_SIZE" ? 413 : 400) : 500);
  if (status >= 500) console.error(error);
  // Errors with their own status have a message written for the user. Any other
  // server error could contain private details, so it gets a general message.
  const hideMessage = status >= 500 && !error.status;
  res.status(status).json({
    error:
      hideMessage
        ? "The request could not be completed. Check the server logs."
        : error.message
  });
}
