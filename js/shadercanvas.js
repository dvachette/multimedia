// shadercanvas.js : exécute un fragment shader écrit comme sur ShaderToy (fourni)
//
// Le code du shader définit :
//   void mainImage(out vec4 fragColor, in vec2 fragCoord)
// et peut utiliser les mêmes variables que ShaderToy :
//   iResolution (vec3), iTime (float), iMouse (vec4), iChannel0 (sampler2D)

const ENTETE = `#version 300 es
precision highp float;
uniform vec3 iResolution;
uniform float iTime;
uniform vec4 iMouse;
uniform sampler2D iChannel0;
out vec4 sortieCouleur;
`;
const PIED = `
void main() { mainImage(sortieCouleur, gl_FragCoord.xy); }
`;
// nombre de lignes ajoutées avant votre code : sert à recaler les numéros de ligne des erreurs
const LIGNES_ENTETE = ENTETE.split('\n').length - 1;

const SOMMETS = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

export class ShaderCanvas {
  constructor(largeur, hauteur) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = largeur; this.canvas.height = hauteur;
    const gl = this.canvas.getContext('webgl2', { preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 indisponible sur ce poste');
    this.gl = gl;
    this.programme = null;

    // Deux triangles qui couvrent tout l'écran : le shader est appelé pour chaque pixel
    this.tampon = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tampon);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  }

  #compilerEtape(type, source) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      // On recale les numéros de ligne sur le code de l'étudiant
      const log = gl.getShaderInfoLog(s).replace(/0:(\d+)/g, (m, n) => `ligne ${n - LIGNES_ENTETE}`);
      gl.deleteShader(s);
      throw new Error(log.trim());
    }
    return s;
  }

  // Compile le code du shader ; lève une erreur lisible en cas de faute
  compiler(code) {
    const gl = this.gl;
    const vs = this.#compilerEtape(gl.VERTEX_SHADER, SOMMETS);
    const fs = this.#compilerEtape(gl.FRAGMENT_SHADER, ENTETE + code + PIED);
    const p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'position');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    if (this.programme) gl.deleteProgram(this.programme);
    this.programme = p;
    this.u = {
      res: gl.getUniformLocation(p, 'iResolution'),
      temps: gl.getUniformLocation(p, 'iTime'),
      souris: gl.getUniformLocation(p, 'iMouse'),
      canal: gl.getUniformLocation(p, 'iChannel0'),
    };
  }

  // Oublie le programme compilé (avant d'en charger un autre)
  oublier() {
    if (this.programme) this.gl.deleteProgram(this.programme);
    this.programme = null;
  }

  // t : temps en secondes ; canal : canvas, image ou vidéo lue par iChannel0 ;
  // souris : [x, y, xClic, yClic] en pixels, origine en bas à gauche
  rendre(t, canal = null, souris = [0, 0, 0, 0]) {
    const gl = this.gl;
    if (!this.programme) return this.canvas;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.programme);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    if (canal) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);   // origine en bas à gauche, comme ShaderToy
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canal);
    }
    gl.uniform3f(this.u.res, this.canvas.width, this.canvas.height, 1);
    gl.uniform1f(this.u.temps, t);
    gl.uniform4f(this.u.souris, ...souris);
    gl.uniform1i(this.u.canal, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tampon);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return this.canvas;
  }
}
