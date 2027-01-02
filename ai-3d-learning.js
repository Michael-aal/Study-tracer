(() => {
  "use strict";
  const SUBJECTS = {
    biology: {
      label: "Biology",
      topics: {
        cell: {
          title: "Animal cell",
          kicker: "BIOLOGY · CELL STRUCTURE",
          object: "cell",
          introduction: "A cell is a living system. Its membrane controls exchange, its nucleus stores instructions, and its organelles carry out specialised jobs.",
          hotspots: [
            { id: "nucleus", label: "Nucleus", title: "Nucleus", text: "The nucleus stores DNA and directs the cell’s activities. It acts as the control centre for growth, repair and protein production." },
            { id: "mitochondria", label: "Mitochondria", title: "Mitochondria", text: "Mitochondria release usable energy from food molecules through cellular respiration." },
            { id: "membrane", label: "Cell membrane", title: "Cell membrane", text: "The flexible membrane controls which substances enter and leave the cell while maintaining its internal environment." },
            { id: "vacuole", label: "Vacuole", title: "Vacuole", text: "Vacuoles store water and dissolved substances and help maintain internal pressure." }
          ],
          sections: [
            ["Why cells matter", "Every tissue is built from cells. Understanding organelles explains how a living cell obtains energy, responds, grows and repairs."],
            ["Structure and function", "Cell parts are organised for specific tasks. The membrane separates the cell, the nucleus controls instructions, and mitochondria supply energy."],
            ["Observe and explain", "Select a hotspot, describe what it looks like, then explain how its structure supports its function."]
          ]
        },
        division: {
          title: "Cell division",
          kicker: "BIOLOGY · CELL DIVISION",
          object: "division",
          introduction: "Cell division creates new cells for growth and repair. The model highlights the nucleus, division centre and separating cell areas.",
          hotspots: [
            { id: "nucleus", label: "Nucleus", title: "Nucleus before division", text: "Before division, DNA is organised inside the nucleus. The cell copies its genetic information so each new cell receives a complete set." },
            { id: "division", label: "Division centre", title: "Division centre", text: "The division centre coordinates separation. The cell reorganises its contents and prepares the two future cells." },
            { id: "membrane", label: "Membrane", title: "Membrane changes", text: "The membrane pinches inward during division, gradually separating the cytoplasm into two cells." },
            { id: "spindle", label: "Spindle fibres", title: "Spindle fibres", text: "Spindle fibres attach to chromosomes and pull copies toward opposite sides of the dividing cell." }
          ],
          sections: [
            ["Copy first", "Before a cell divides, it copies its DNA. This preserves the instructions needed by both daughter cells."],
            ["Separate carefully", "Spindle fibres organise and pull chromosomes to opposite sides. Accurate separation prevents cells from receiving missing or extra DNA."],
            ["Two daughter cells", "The membrane closes around each set of contents, producing two cells that can grow and carry out their functions."]
          ]
        }
      }
    },
    physics: {
      label: "Physics",
      topics: {
        motion: {
          title: "Forces and motion",
          kicker: "PHYSICS · FORCES AND MOTION",
          object: "motion",
          introduction: "Forces change motion. The block demonstrates an applied force, the surface reaction and the effect of mass on acceleration.",
          hotspots: [
            { id: "force", label: "Applied force", title: "Applied force", text: "The yellow arrow represents a force applied to the block. A net force changes the block’s velocity." },
            { id: "mass", label: "Mass", title: "Mass", text: "Mass is the amount of matter in the block. With the same force, a larger mass has a smaller acceleration." },
            { id: "surface", label: "Surface", title: "Surface and friction", text: "The surface can resist motion through friction. The net force is the applied force minus opposing forces." }
          ],
          sections: [
            ["Newton’s second law", "Net force equals mass multiplied by acceleration. A larger net force creates a larger acceleration for the same mass."],
            ["Balanced and unbalanced", "Balanced forces produce no change in motion. An unbalanced net force changes speed or direction."],
            ["Observe the model", "Pause the motion and compare the force arrow with the block’s movement. The arrow shows direction, not the block’s current speed."]
          ]
        },
        circuit: {
          title: "Electrical circuit",
          kicker: "PHYSICS · ELECTRICAL CIRCUITS",
          object: "circuit",
          introduction: "A closed circuit provides a complete path for charge. The battery supplies energy, wires carry charge, and the bulb converts energy to light.",
          hotspots: [
            { id: "battery", label: "Battery", title: "Battery", text: "The battery supplies electrical energy and establishes a potential difference that drives charge around the circuit." },
            { id: "bulb", label: "Bulb", title: "Bulb", text: "The bulb’s filament resists current and converts electrical energy into light and heat." },
            { id: "switch", label: "Switch", title: "Switch", text: "A switch opens or closes the circuit. An open switch breaks the path, so charge cannot continue around the loop." }
          ],
          sections: [
            ["A complete loop", "Current can flow only when there is a complete conducting path from one battery terminal back to the other."],
            ["Energy transfer", "The battery supplies energy; components transfer that energy to useful forms such as light, heat or motion."],
            ["Current and resistance", "Current depends on potential difference and resistance. A larger resistance reduces current for the same voltage."]
          ]
        }
      }
    },
    chemistry: {
      label: "Chemistry",
      topics: {
        atom: {
          title: "Atomic structure",
          kicker: "CHEMISTRY · ATOMIC STRUCTURE",
          object: "atom",
          introduction: "Atoms contain a dense nucleus surrounded by electrons. The model focuses on protons, neutrons and electron shells.",
          hotspots: [
            { id: "nucleus", label: "Nucleus", title: "Nucleus", text: "The nucleus contains protons and neutrons. Protons determine the element, while neutrons add mass and help stabilise the nucleus." },
            { id: "electron", label: "Electron", title: "Electron", text: "Electrons carry negative charge and occupy regions around the nucleus. Their arrangement controls chemical behaviour." },
            { id: "orbit", label: "Electron shell", title: "Electron shell", text: "Shells describe energy levels where electrons are likely to be found. Electrons in outer shells are most involved in bonding." }
          ],
          sections: [
            ["The nucleus", "Most atomic mass is concentrated in the nucleus. The number of protons defines the element."],
            ["Electrons and energy", "Electrons occupy energy levels. They can move between levels when energy is absorbed or released."],
            ["Chemical identity", "An atom’s electron arrangement explains why elements react in characteristic ways."]
          ]
        },
        molecule: {
          title: "Molecular bonds",
          kicker: "CHEMISTRY · MOLECULAR STRUCTURE",
          object: "molecule",
          introduction: "A molecule is a group of atoms joined by bonds. This methane model shows a central carbon bonded to four hydrogen atoms.",
          hotspots: [
            { id: "carbon", label: "Carbon", title: "Carbon atom", text: "Carbon has four valence electrons, so it can form four covalent bonds with other atoms." },
            { id: "hydrogen", label: "Hydrogen", title: "Hydrogen atom", text: "Hydrogen has one valence electron and forms one covalent bond." },
            { id: "bond", label: "Covalent bond", title: "Covalent bond", text: "A covalent bond forms when atoms share a pair of electrons. The shared pair holds the atoms together." }
          ],
          sections: [
            ["Sharing electrons", "Covalent bonds form when atoms share electrons to achieve stable outer electron arrangements."],
            ["Geometry matters", "The four bonds around carbon arrange themselves in a tetrahedral shape, which affects molecular properties."],
            ["From formula to model", "CH₄ means one carbon atom bonded to four hydrogen atoms. A 3D model makes the spatial arrangement visible."]
          ]
        }
      }
    },
    mathematics: {
      label: "Mathematics",
      topics: {
        solids: {
          title: "Geometric solids",
          kicker: "MATHEMATICS · GEOMETRIC SOLIDS",
          object: "solids",
          introduction: "Three-dimensional solids have faces, edges, vertices and volume. Rotate the model to compare a cube, sphere and cone.",
          hotspots: [
            { id: "cube", label: "Cube", title: "Cube", text: "A cube has six congruent square faces, twelve edges and eight vertices. Its volume is side³." },
            { id: "sphere", label: "Sphere", title: "Sphere", text: "A sphere is the set of points at a fixed distance from a centre. Its volume is 4/3πr³." },
            { id: "cone", label: "Cone", title: "Cone", text: "A cone has a circular base and a curved surface that narrows to one vertex. Its volume is 1/3πr²h." }
          ],
          sections: [
            ["Dimensions", "Length measures one dimension, area two, and volume three. Solid models make the third dimension visible."],
            ["Faces and surfaces", "A face is a flat surface. Curved surfaces, such as a sphere or cone, do not form flat polygon faces."],
            ["Volume formulas", "Each formula describes how the solid’s dimensions determine the space it occupies."]
          ]
        },
        transform: {
          title: "3D transformations",
          kicker: "MATHEMATICS · 3D TRANSFORMATIONS",
          object: "transform",
          introduction: "Transformations move or resize shapes while preserving relationships. The model shows rotation, reflection and a coordinate plane.",
          hotspots: [
            { id: "cube", label: "Original shape", title: "Original shape", text: "The original cube provides a reference. Transformations change position or orientation without changing the shape’s basic properties." },
            { id: "axis", label: "Axis", title: "Rotation axis", text: "Rotation turns a shape around an axis. Every point follows a circular path around that axis." },
            { id: "plane", label: "Plane", title: "Reflection plane", text: "A reflection produces a mirror image across a plane. Corresponding points are the same perpendicular distance from the plane." }
          ],
          sections: [
            ["Rotation", "A rotation requires a centre or axis, a direction and an angle. The shape’s size remains unchanged."],
            ["Reflection", "A reflection flips a shape across a line or plane. It preserves size and shape but reverses orientation."],
            ["Coordinate thinking", "Coordinates describe positions. Transformation rules update coordinates to predict a shape’s new position."]
          ]
        }
      }
    },
    computing: {
      label: "Computer Science",
      topics: {
        array: {
          title: "Arrays and indices",
          kicker: "COMPUTER SCIENCE · ARRAYS",
          object: "array",
          introduction: "An array stores ordered values in positions called indices. The model shows values, index positions and a fixed capacity.",
          hotspots: [
            { id: "index", label: "Index", title: "Index", text: "An index identifies a position. Many languages start arrays at index 0, so the first item is at 0." },
            { id: "value", label: "Value", title: "Stored value", text: "Each array position stores a value. The value can be read or replaced without changing the array’s order." },
            { id: "capacity", label: "Capacity", title: "Capacity", text: "Capacity is the number of positions the array can hold. A fixed array cannot grow beyond that capacity." }
          ],
          sections: [
            ["Ordered storage", "Arrays keep items in sequence. The order is important because each position has a known index."],
            ["Direct access", "An array can access a known index directly. This makes indexed lookup fast compared with searching through every item."],
            ["Bounds", "An index outside the array’s valid range is an error. Checking bounds prevents accidental memory or data access."]
          ]
        },
        sorting: {
          title: "Sorting algorithm",
          kicker: "COMPUTER SCIENCE · SORTING",
          object: "sorting",
          introduction: "Sorting puts values in an order. The animated bars show comparisons and swaps in a simple selection-sort process.",
          hotspots: [
            { id: "bar", label: "Value", title: "Value bar", text: "The bar height represents a value. Sorting changes the order of values without changing the values themselves." },
            { id: "comparison", label: "Comparison", title: "Comparison", text: "A comparison checks which of two values should come first. Sorting algorithms make many comparisons." },
            { id: "swap", label: "Swap", title: "Swap", text: "A swap exchanges two positions. Selection sort moves the smallest remaining value into the next sorted position." }
          ],
          sections: [
            ["The goal", "A sorted list makes searching, reporting and comparison easier. The required order is usually ascending or descending."],
            ["Comparisons", "The algorithm compares values to decide their relative order. More items usually require more comparisons."],
            ["Swaps and efficiency", "A swap changes positions. Selection sort performs few swaps but many comparisons, so efficiency depends on the task."]
          ]
        }
      }
    }
  };

  const subjectButtons = document.getElementById("ai3d-subjects");
  const topicButtons = document.getElementById("ai3d-topics");
  const stage = document.getElementById("ai3d-stage");
  const status = document.getElementById("ai3d-load-status");
  const explanationTitle = document.getElementById("ai3d-explanation-title");
  const explanationText = document.getElementById("ai3d-explanation-text");
  const hotspotList = document.getElementById("ai3d-hotspot-list");
  let currentSubject = "biology";
  let currentTopic = "cell";
  let sceneApi = null;
  let objectModule = null;
  let currentHotspots = [];

  function selectedTopic() {
    return SUBJECTS[currentSubject].topics[currentTopic];
  }

  function renderSubjects() {
    subjectButtons.replaceChildren();
    Object.entries(SUBJECTS).forEach(([key, subject]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.role = "tab";
      button.textContent = subject.label;
      button.setAttribute("aria-selected", String(key === currentSubject));
      button.addEventListener("click", () => {
        currentSubject = key;
        currentTopic = Object.keys(SUBJECTS[key].topics)[0];
        renderSubjects();
        renderTopics();
        openTopic();
      });
      subjectButtons.append(button);
    });
  }

  function renderTopics() {
    topicButtons.replaceChildren();
    Object.entries(SUBJECTS[currentSubject].topics).forEach(([key, topic]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.role = "tab";
      button.textContent = topic.title;
      button.setAttribute("aria-selected", String(key === currentTopic));
      button.addEventListener("click", () => {
        currentTopic = key;
        renderTopics();
        openTopic();
      });
      topicButtons.append(button);
    });
  }

  function renderHotspotList(hotspots) {
    hotspotList.replaceChildren();
    hotspots.forEach(hotspot => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = hotspot.label;
      button.dataset.hotspot = hotspot.id;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => selectHotspot(hotspot.id));
      hotspotList.append(button);
    });
  }

  function selectHotspot(id) {
    const hotspot = currentHotspots.find(item => item.id === id);
    if (!hotspot) return;
    explanationTitle.textContent = hotspot.title;
    explanationText.textContent = hotspot.text;
    hotspotList.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.hotspot === id)));
    stage.querySelectorAll(".ai3d-hotspot").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.hotspot === id)));
  }

  function showFallback(topic) {
    stage.replaceChildren();
    stage.classList.add("is-fallback");
    const fallback = document.createElement("div");
    fallback.className = "ai3d-fallback";
    fallback.innerHTML = '<div class="ai3d-fallback-object">' + topic.title + '</div><p>WebGL is unavailable in this browser. A 2D educational fallback is shown so the explanation remains usable. Try a modern browser with hardware acceleration for the interactive 3D model.</p>';
    stage.append(fallback);
    status.textContent = "2D fallback";
  }

  async function openTopic() {
    const topic = selectedTopic();
    const params = new URLSearchParams({ subject: currentSubject, topic: currentTopic });
    history.replaceState({}, "", "ai-3d-learning.html?" + params.toString());
    document.getElementById("ai3d-topic-kicker").textContent = topic.kicker;
    document.getElementById("ai3d-topic-title").textContent = topic.title;
    document.getElementById("ai3d-introduction").textContent = topic.introduction;
    currentHotspots = topic.hotspots;
    renderHotspotList(topic.hotspots);
    explanationTitle.textContent = "Select a hotspot";
    explanationText.textContent = "Choose a labelled point on the object to see its role and a clear explanation.";
    const sections = document.getElementById("ai3d-lesson-sections");
    sections.replaceChildren();
    topic.sections.forEach(([heading, text]) => {
      const section = document.createElement("article");
      section.className = "ai3d-lesson-section";
      const h3 = document.createElement("h3");
      h3.textContent = heading;
      const p = document.createElement("p");
      p.textContent = text;
      section.append(h3, p);
      sections.append(section);
    });
    if (sceneApi && typeof sceneApi.dispose === "function") sceneApi.dispose();
    sceneApi = null;
    stage.replaceChildren();
    stage.classList.remove("is-fallback");
    const loading = document.createElement("div");
    loading.className = "ai3d-stage-loading";
    loading.textContent = "Loading 3D learning object…";
    stage.append(loading);
    status.textContent = "Loading";
    try {
      objectModule = objectModule || await new Promise((resolve, reject) => {
        if (window.StudyTracer3D) {
          resolve(window.StudyTracer3D);
          return;
        }
        const existing = document.querySelector('script[data-ai-3d-bundle]');
        if (existing) {
          existing.addEventListener("load", () => resolve(window.StudyTracer3D), { once: true });
          existing.addEventListener("error", () => reject(new Error("The 3D learning bundle could not be loaded.")), { once: true });
          return;
        }
        const script = document.createElement("script");
        script.src = "ai-3d-objects.bundle.js";
        script.dataset.ai3dBundle = "true";
        script.addEventListener("load", () => resolve(window.StudyTracer3D), { once: true });
        script.addEventListener("error", () => reject(new Error("The 3D learning bundle could not be loaded.")), { once: true });
        document.head.append(script);
      });
      if (!objectModule.supportsWebGL()) {
        showFallback(topic);
        return;
      }
      sceneApi = objectModule.createScene({
        host: stage,
        object: topic.object,
        hotspots: topic.hotspots,
        onHotspot: selectHotspot,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches
      });
      status.textContent = "Interactive";
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        sceneApi.setAnimation(false);
        document.getElementById("ai3d-animation").textContent = "Play motion";
        document.getElementById("ai3d-animation").setAttribute("aria-pressed", "false");
      }
    } catch (error) {
      console.warn("3D learning object unavailable", error);
      showFallback(topic);
    }
  }

  document.getElementById("ai3d-rotate-left").addEventListener("click", () => { if (sceneApi) sceneApi.rotate(-0.35); });
  document.getElementById("ai3d-rotate-right").addEventListener("click", () => { if (sceneApi) sceneApi.rotate(0.35); });
  document.getElementById("ai3d-zoom-out").addEventListener("click", () => { if (sceneApi) sceneApi.zoomBy(0.18); });
  document.getElementById("ai3d-zoom-in").addEventListener("click", () => { if (sceneApi) sceneApi.zoomBy(-0.18); });
  document.getElementById("ai3d-reset").addEventListener("click", () => { if (sceneApi) sceneApi.reset(); });
  document.getElementById("ai3d-animation").addEventListener("click", event => {
    if (!sceneApi) return;
    const playing = event.currentTarget.getAttribute("aria-pressed") === "true";
    sceneApi.setAnimation(!playing);
    event.currentTarget.setAttribute("aria-pressed", String(!playing));
    event.currentTarget.textContent = playing ? "Play motion" : "Pause motion";
  });

  const params = new URLSearchParams(location.search);
  const requestedSubject = params.get("subject");
  const requestedTopic = params.get("topic");
  if (SUBJECTS[requestedSubject]) currentSubject = requestedSubject;
  if (SUBJECTS[currentSubject].topics[requestedTopic]) currentTopic = requestedTopic;
  renderSubjects();
  renderTopics();
  openTopic();
})();
