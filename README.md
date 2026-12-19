# 3D Railway Map

An interactive 3D map of the rail networks of mainland China, Hong Kong, Macau and Taiwan.

**Live map: https://wilsonziweiwang.github.io/3d-railway/**

![The whole map with the layer controls](screenshots/overview.jpg)

**Layers pulled apart**

![Side view with each type of rail on its own layer](screenshots/layers.jpg)

**Yangtze River Delta**

![High-speed, conventional and metro lines around Shanghai](screenshots/yangtze-delta.jpg)

## What it shows

- High-speed rail corridors
- Intercity and suburban lines
- Fast and conventional lines shared with freight
- Lines under construction
- Metro and tram lines in 50 cities

Network as of December 2026.

## Using the map

- Drag to orbit, scroll to zoom, right-drag to pan, double-click to centre.
- Switch layers and individual cities on or off, or pull the layers apart.
- Fly to a region, province or city to see its key figures.
- Pick a line from the list to find it on the map.
- Change the language at the top right: English, 中文 (Chinese) or 日本語 (Japanese).

## Running it locally

There is no build step. Keep the whole folder together, because `index.html`
loads the files in `js/`, `lang/` and `data/`. Then open `index.html` in a
browser, or serve the folder:

```sh
python -m http.server 8000
```

Then visit http://localhost:8000. An internet connection is needed because the
page loads [three.js](https://threejs.org/) and a web font from public CDNs.

## Accuracy

This is a schematic, not a survey map. Station positions and routes are placed
by hand and are approximate. Province and region boundaries are simplified from
[Apache ECharts](https://echarts.apache.org/) map data and are not
authoritative, especially along disputed borders.

The sources for the data are listed under **Sources** at the bottom of the map.

## Contributing

Corrections and missing lines are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Third-party material, including three.js, the web font and the
boundary data derived from Apache ECharts, keeps its own license.
