// Writes the generated data files that the page loads with classic <script> tags.

// JSON that is safe inside a script: no "</script>", and no line separators that old JavaScript can't read in a string.
export const sourceJSON = value => JSON.stringify(value)
  .replaceAll('<', '\\u003c')
  .replaceAll('\u2028', '\\u2028')
  .replaceAll('\u2029', '\\u2029');

// map.js: the header, then the map.
export const mapSource = (header, data) => header + `RailMaps.add(${sourceJSON(data)});\n`;

// One language's text for one map, such as ja.js.
export const textSource = (header, mapId, language, data) => header + `RailMaps.addText('${mapId}', ${sourceJSON(language)}, ${sourceJSON(data)});\n`;
