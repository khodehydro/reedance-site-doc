// Constraints shared by the pack builder and API, matching the inspected Android installer.
function validDisplayVersion(value) {
 return typeof value === 'string' && value.length <= 40 && /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.test(value);
}
function validCoverDimensions(meta) {
 return Number.isInteger(meta.width) && Number.isInteger(meta.height) && meta.width > 0 && meta.height > 0 && meta.width <= 8192 && meta.height <= 8192 && meta.width * meta.height <= 32000000 && !(meta.pages > 1);
}
module.exports = {validDisplayVersion, validCoverDimensions};
