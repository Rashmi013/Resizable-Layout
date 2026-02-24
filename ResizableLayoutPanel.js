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
          position: relative;
          width: 100%;
          height: 100%;
        }

        .panel {
          position: absolute;
          background: #f9f9f9;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: sans-serif;
          border: 1px solid #eee;
        }

        .divider {
          position: absolute;
          background: #ddd;
          z-index: 10;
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
    this.dividers = [];

    let offset = 0;

    for (let i = 0; i < this.panelCount; i++) {
      const panel = document.createElement("div");
      panel.classList.add("panel");
      panel.textContent = `Panel ${i + 1}`;

      this.setPanelPosition(panel, offset, sizes[i]);
      offset += sizes[i];

      this.panels.push(panel);
      container.appendChild(panel);

      if (i < this.panelCount - 1) {
        const divider = document.createElement("div");
        divider.classList.add("divider");
        divider.dataset.index = i;

        this.setDividerPosition(divider, offset);

        divider.addEventListener("mousedown", this.onDragStart.bind(this));
        this.dividers.push(divider);
        container.appendChild(divider);
      }
    }
  }

  setPanelPosition(panel, startPercent, sizePercent) {
    if (this.direction === "horizontal") {
      panel.style.left = startPercent + "%";
      panel.style.width = sizePercent + "%";
      panel.style.top = "0";
      panel.style.height = "100%";
    } else {
      panel.style.top = startPercent + "%";
      panel.style.height = sizePercent + "%";
      panel.style.left = "0";
      panel.style.width = "100%";
    }
  }

  setDividerPosition(divider, percent) {
    if (this.direction === "horizontal") {
      divider.style.left = percent + "%";
      divider.style.top = "0";
      divider.style.width = "6px";
      divider.style.height = "100%";
      divider.style.cursor = "col-resize";
      divider.style.transform = "translateX(-3px)";
    } else {
      divider.style.top = percent + "%";
      divider.style.left = "0";
      divider.style.height = "6px";
      divider.style.width = "100%";
      divider.style.cursor = "row-resize";
      divider.style.transform = "translateY(-3px)";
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
    const deltaPx = currentPos - this.dragData.startPos;
    const deltaPercent = (deltaPx / this.dragData.containerSize) * 100;

    const index = this.dragData.index;

    const panelA = this.panels[index];
    const panelB = this.panels[index + 1];

    const sizeA = parseFloat(panelA.style[this.direction === "vertical" ? "height" : "width"]);
    const sizeB = parseFloat(panelB.style[this.direction === "vertical" ? "height" : "width"]);

    const newA = sizeA + deltaPercent;
    const newB = sizeB - deltaPercent;

    const minPercent = (this.minSize / this.dragData.containerSize) * 100;
    if (newA < minPercent || newB < minPercent) return;

    panelA.style[this.direction === "vertical" ? "height" : "width"] = newA + "%";
    panelB.style[this.direction === "vertical" ? "height" : "width"] = newB + "%";

    this.updateLayout();
    this.dragData.startPos = currentPos;
  };

  updateLayout() {
    let offset = 0;

    this.panels.forEach((panel, i) => {
      const size = parseFloat(panel.style[this.direction === "vertical" ? "height" : "width"]);
      this.setPanelPosition(panel, offset, size);
      offset += size;

      if (this.dividers[i]) {
        this.setDividerPosition(this.dividers[i], offset);
      }
    });
  }

  onDragEnd = () => {
    this.dragData = null;
    document.removeEventListener("mousemove", this.onDragMove);
    document.removeEventListener("mouseup", this.onDragEnd);
  };
}

customElements.define("resizable-layout-panel", ResizableLayoutPanel);
