# Glass light field

A beveled glass prism catches violet light and casts a fan of colored rays. Drag to tilt it and watch the texture shift inside each face.

[Try the live demo](https://leandrerutz.github.io/glass-light-field/), or download the files and open `index.html` in a browser. Use the arrow keys to tilt the focused prism, or press Home to reset its angle. The motion button pauses the idle rotation. Reduced-motion settings start the scene paused.

The renderer projects the prism's faces onto a 2D canvas, draws them from back to front, and maps a second reflection inside the front face. The texture is embedded in the demo so it runs offline.
