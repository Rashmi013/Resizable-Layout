class ResizableLayoutPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    this.dragData = null;
    this.minSize = 50;
  }

  static get observedAttributes() {
    return ["direction", "numberofresizablepanels"];
  }

  attributeChangedCallback() {
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const direction = this.getAttribute("direction") || "horizontal";
    let panelCount = parseInt(this.getAttribute("numberofresizablepanels")) || 2;
    panelCount = Math.max(2, Math.min(5, panelCount));

    this.direction = direction;
    this.panelCount = panelCount;

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          width: 100%;
          height: 100%;
          border: 1px solid #ccc;
          overflow: hidden;
          user-select: none;
        }

        .container {
          display: flex;
          width: 100%;
          height: 100%;
          flex-direction: ${direction === "vertical" ? "column" : "row"};
        }

        .panel {
          flex: 1;
          min-width: 50px;
          min-height: 50px;
          background: #f9f9f9;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: sans-serif;
        }

        .divider {
          background: #ddd;
          ${direction === "vertical" ? "height: 6px; cursor: row-resize;" : "width: 6px; cursor: col-resize;"}
          flex-shrink: 0;
        }

        .divider:hover {
          background: #aaa;
        }
      </style>
      <div class="container"></div>
    `;

    this.setupPanels();
  }

  setupPanels() {
    const container = this.shadowRoot.querySelector(".container");
    container.innerHTML = "";

    const sizes = Array(this.panelCount).fill(100 / this.panelCount);

    this.panels = [];

    for (let i = 0; i < this.panelCount; i++) {
      const panel = document.createElement("div");
      panel.classList.add("panel");
      panel.textContent = `Panel ${i + 1}`;
      panel.style.flexBasis = sizes[i] + "%";
      this.panels.push(panel);
      container.appendChild(panel);

      if (i < this.panelCount - 1) {
        const divider = document.createElement("div");
        divider.classList.add("divider");
        divider.dataset.index = i;
        divider.addEventListener("mousedown", this.onDragStart.bind(this));
        container.appendChild(divider);
      }
    }
  }

  onDragStart(e) {
    const index = parseInt(e.target.dataset.index);
    const rect = this.shadowRoot.querySelector(".container").getBoundingClientRect();

    this.dragData = {
      index,
      startPos: this.direction === "vertical" ? e.clientY : e.clientX,
      containerSize: this.direction === "vertical" ? rect.height : rect.width
    };

    document.addEventListener("mousemove", this.onDragMove);
    document.addEventListener("mouseup", this.onDragEnd);
  }

  onDragMove = (e) => {
    if (!this.dragData) return;

    const currentPos = this.direction === "vertical" ? e.clientY : e.clientX;
    const delta = currentPos - this.dragData.startPos;

    const index = this.dragData.index;
    const containerSize = this.dragData.containerSize;

    const panelA = this.panels[index];
    const panelB = this.panels[index + 1];

    const sizeA = panelA.getBoundingClientRect()[this.direction === "vertical" ? "height" : "width"];
    const sizeB = panelB.getBoundingClientRect()[this.direction === "vertical" ? "height" : "width"];

    const newSizeA = sizeA + delta;
    const newSizeB = sizeB - delta;

    if (newSizeA < this.minSize || newSizeB < this.minSize) return;

    const percentA = (newSizeA / containerSize) * 100;
    const percentB = (newSizeB / containerSize) * 100;

    panelA.style.flexBasis = percentA + "%";
    panelB.style.flexBasis = percentB + "%";

    this.dragData.startPos = currentPos;
  };

  onDragEnd = () => {
    this.dragData = null;
    document.removeEventListener("mousemove", this.onDragMove);
    document.removeEventListener("mouseup", this.onDragEnd);
  };
}

customElements.define("resizable-layout-panel", ResizableLayoutPanel);