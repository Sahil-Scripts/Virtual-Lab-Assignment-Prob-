// Toggle dark mode
function toggleDarkMode() {
  document.getElementById("htmlRoot").classList.toggle("dark");
}

// Get all permutations (used for Exhaustive Search)
function getPermutations(arr) {
  if (arr.length === 0) return [[]];
  const result = [];
  for (let i = 0; i < arr.length; i++) {
    const current = arr[i];
    const remaining = arr.slice(0, i).concat(arr.slice(i + 1));
    const remainingPerms = getPermutations(remaining);
    for (const perm of remainingPerms) {
      result.push([current, ...perm]);
    }
  }
  return result;
}

// Factorial
function factorial(n) {
  return n <= 1 ? 1 : n * factorial(n - 1);
}

// Generate cost matrix inputs
function generateMatrix() {
  const size = parseInt(document.getElementById("matrixSize").value);
  const container = document.getElementById("matrixContainer");
  container.innerHTML = "";

  const columnLabelRow = document.createElement("div");
  columnLabelRow.className = "flex gap-2 mb-2";
  columnLabelRow.innerHTML = `<div class="w-16"></div>`;
  for (let j = 0; j < size; j++) {
    const label = document.createElement("div");
    label.className = "w-16 text-center font-semibold text-sm text-gray-600 dark:text-gray-300";
    label.textContent = `Job ${j + 1}`;
    columnLabelRow.appendChild(label);
  }
  container.appendChild(columnLabelRow);

  for (let i = 0; i < size; i++) {
    const row = document.createElement("div");
    row.className = "flex gap-2 items-center";

    const rowLabel = document.createElement("div");
    rowLabel.className = "w-16 text-right pr-2 font-semibold text-sm text-gray-600 dark:text-gray-300";
    rowLabel.textContent = `Person ${i + 1}`;
    row.appendChild(rowLabel);

    for (let j = 0; j < size; j++) {
      const input = document.createElement("input");
      input.type = "number";
      input.className = "w-16 p-2 rounded border dark:bg-gray-700 dark:border-gray-600";
      input.placeholder = `C${i + 1}${j + 1}`;
      row.appendChild(input);
    }
    container.appendChild(row);
  }
}

// Draw visual assignment on canvas
function drawVisualAssignment(assignments, size, matrix, best = false, pruned = false) {
  const canvas = document.getElementById("visualCanvas");
  canvas.innerHTML = "";

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "absolute inset-0 w-full h-full");

  const nodeRadius = 20;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const paddingX = 60;
  const gapX = (width - 2 * paddingX) / (size - 1);
  const topY = 80;
  const bottomY = height - 80;

  for (let i = 0; i < size; i++) {
    const x = paddingX + i * gapX;

    const workerCircle = document.createElementNS(svgNS, "circle");
    workerCircle.setAttribute("cx", x);
    workerCircle.setAttribute("cy", topY);
    workerCircle.setAttribute("r", nodeRadius);
    workerCircle.setAttribute("fill", "#3b82f6");
    svg.appendChild(workerCircle);

    const workerText = document.createElementNS(svgNS, "text");
    workerText.setAttribute("x", x);
    workerText.setAttribute("y", topY + 5);
    workerText.setAttribute("text-anchor", "middle");
    workerText.setAttribute("fill", "white");
    workerText.setAttribute("font-size", "14");
    workerText.textContent = `W${i + 1}`;
    svg.appendChild(workerText);

    const jobCircle = document.createElementNS(svgNS, "circle");
    jobCircle.setAttribute("cx", x);
    jobCircle.setAttribute("cy", bottomY);
    jobCircle.setAttribute("r", nodeRadius);
    jobCircle.setAttribute("fill", "#10b981");
    svg.appendChild(jobCircle);

    const jobText = document.createElementNS(svgNS, "text");
    jobText.setAttribute("x", x);
    jobText.setAttribute("y", bottomY + 5);
    jobText.setAttribute("text-anchor", "middle");
    jobText.setAttribute("fill", "white");
    jobText.setAttribute("font-size", "14");
    jobText.textContent = `J${i + 1}`;
    svg.appendChild(jobText);
  }

  assignments.forEach((job, worker) => {
    const x1 = paddingX + worker * gapX;
    const y1 = topY;
    const x2 = paddingX + job * gapX;
    const y2 = bottomY;

    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
    line.setAttribute("stroke", pruned ? "#ef4444" : best ? "#22c55e" : "#6b7280");
    line.setAttribute("stroke-width", "2");
    line.setAttribute("marker-end", "url(#arrowhead)");
    svg.appendChild(line);

    const costText = document.createElementNS(svgNS, "text");
    costText.setAttribute("x", (x1 + x2) / 2);
    costText.setAttribute("y", (y1 + y2) / 2 - 10);
    costText.setAttribute("text-anchor", "middle");
    costText.setAttribute("fill", pruned ? "#dc2626" : best ? "#16a34a" : "#374151");
    costText.setAttribute("font-size", "12");
    costText.textContent = matrix[worker][job];
    svg.appendChild(costText);
  });

  const defs = document.createElementNS(svgNS, "defs");
  defs.innerHTML = `
    <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="0" refY="3.5" orient="auto">
      <polygon points="0 0, 10 3.5, 0 7" fill="currentColor" />
    </marker>
  `;
  svg.appendChild(defs);
  canvas.appendChild(svg);
}

// Start simulation
function startSimulation() {
  const size = parseInt(document.getElementById("matrixSize").value);
  const inputs = document.querySelectorAll("#matrixContainer input");
  const matrix = [];
  let index = 0;
  for (let i = 0; i < size; i++) {
    const row = [];
    for (let j = 0; j < size; j++) {
      row.push(parseInt(inputs[index].value) || 0);
      index++;
    }
    matrix.push(row);
  }

  const algorithm = document.getElementById("algorithmChoice").value;
  const output = document.getElementById("simulationOutput");
  output.innerHTML = "";

  if (algorithm === "exhaustive") {
    const jobs = Array.from({ length: size }, (_, i) => i);
    const permutations = getPermutations(jobs);
    let minCost = Infinity;
    let bestAssignment = null;
    const stepDivs = [];

    const header = document.createElement("div");
    header.innerHTML = `<p class='text-blue-500 mb-4 animate-pulse'>🧠 Running Exhaustive Search...</p>
                        <p>🧠 Total possible assignments: ${factorial(size)}</p><br/>`;
    output.appendChild(header);

    permutations.forEach((assignment, idx) => {
      let totalCost = 0;
      const stepBreakdown = [];

      assignment.forEach((job, worker) => {
        const cost = matrix[worker][job];
        totalCost += cost;
        stepBreakdown.push(`Worker ${worker + 1} → Job ${job + 1} (Cost: ${cost})`);
      });

      const isBest = totalCost < minCost;
      if (isBest) {
        minCost = totalCost;
        bestAssignment = assignment;
      }

      drawVisualAssignment(assignment, size, matrix, isBest);

      const stepDiv = document.createElement("div");
      stepDiv.className = "step hidden transition-all duration-500 ease-in-out transform opacity-0 translate-y-4";
      stepDiv.innerHTML = `
        <div class="mb-4 p-4 rounded-lg shadow-md ${isBest ? "bg-green-100" : "bg-gray-100"}">
          <p class="font-semibold text-lg">🔢 Assignment #${idx + 1}</p>
          <p>${stepBreakdown.join(" | ")}</p>
          <p>Total Cost = <span class="${isBest ? "text-green-500 font-bold" : "text-gray-500"}">${totalCost}</span></p>
        </div>
      `;
      stepDivs.push(stepDiv);
      output.appendChild(stepDiv);
    });

    const finalResult = document.createElement("div");
    finalResult.className = "hidden final-step opacity-0 transition-opacity duration-1000 mt-6";
    finalResult.innerHTML = `
      <p class="text-green-500 font-bold text-xl animate-bounce mt-6">✅ Optimal Assignment Found: [${bestAssignment.map(i => i + 1).join(" → ")}]</p>
      <p class="text-green-500 font-bold">Minimum Cost: ${minCost}</p>
    `;
    output.appendChild(finalResult);

    stepDivs.forEach((div, i) => {
      setTimeout(() => {
        div.classList.remove("hidden");
        div.classList.add("opacity-100", "translate-y-0");
      }, 400 * i);
    });

    setTimeout(() => {
      finalResult.classList.remove("hidden");
      finalResult.classList.add("opacity-100");
    }, 400 * stepDivs.length + 300);
  }

  // Branch and Bound
  else if (algorithm === "bnb") {
    const PriorityQueue = function () {
      let queue = [];
      return {
        enqueue: function (node) {
          queue.push(node);
          queue.sort((a, b) => a.bound - b.bound);
        },
        dequeue: function () {
          return queue.shift();
        },
        isEmpty: function () {
          return queue.length === 0;
        },
      };
    };

    function calculateLowerBound(costMatrix, level, assignment, size) {
      let bound = 0;
      const assignedJobs = new Set(assignment.slice(0, level));
      for (let i = level; i < size; i++) {
        let min = Infinity;
        for (let j = 0; j < size; j++) {
          if (!assignedJobs.has(j)) {
            min = Math.min(min, costMatrix[i][j]);
          }
        }
        bound += min;
      }
      return bound;
    }

    const pq = PriorityQueue();
    pq.enqueue({ level: 0, assignment: [], cost: 0, bound: 0 });

    let minCost = Infinity;
    let bestAssignment = [];
    const stepDivs = [];

    const header = document.createElement("div");
    header.innerHTML = `<p class='text-yellow-500 mb-4 animate-pulse'>🔧 Running Branch and Bound...</p>`;
    output.appendChild(header);

    while (!pq.isEmpty()) {
      const node = pq.dequeue();
      const { level, assignment, cost } = node;

      if (level === size) {
        if (cost < minCost) {
          minCost = cost;
          bestAssignment = assignment;
        }
        continue;
      }

      for (let j = 0; j < size; j++) {
        if (!assignment.includes(j)) {
          const newAssignment = [...assignment, j];
          const newCost = cost + matrix[level][j];
          const bound = newCost + calculateLowerBound(matrix, level + 1, newAssignment, size);

          const pruned = bound >= minCost;
          drawVisualAssignment(newAssignment, size, matrix, false, pruned);

          const stepDiv = document.createElement("div");
          stepDiv.className = "step hidden transition-all duration-500 ease-in-out transform opacity-0 translate-y-4";
          stepDiv.innerHTML = `
            <div class="mb-4 p-4 rounded-lg shadow-md ${pruned ? "bg-red-100" : "bg-yellow-100"}">
              <p class="font-semibold text-lg">📊 Step #${stepDivs.length + 1}</p>
              <p>Assignment: ${newAssignment.map((j, i) => `W${i + 1} → J${j + 1}`).join(" | ")}</p>
              <p>Total Cost = ${newCost}, Bound = ${bound} ${pruned ? "(Pruned ❌)" : ""}</p>
            </div>
          `;
          stepDivs.push(stepDiv);
          output.appendChild(stepDiv);

          if (!pruned) {
            pq.enqueue({ level: level + 1, assignment: newAssignment, cost: newCost, bound });
          }
        }
      }
    }

    const finalResult = document.createElement("div");
    finalResult.className = "hidden final-step opacity-0 transition-opacity duration-1000 mt-6";
    finalResult.innerHTML = `
      <p class="text-green-500 font-bold text-xl animate-bounce mt-6">✅ Optimal Assignment Found: [${bestAssignment.map(i => i + 1).join(" → ")}]</p>
      <p class="text-green-500 font-bold">Minimum Cost: ${minCost}</p>
    `;
    output.appendChild(finalResult);

    stepDivs.forEach((div, i) => {
      setTimeout(() => {
        div.classList.remove("hidden");
        div.classList.add("opacity-100", "translate-y-0");
      }, 400 * i);
    });

    setTimeout(() => {
      finalResult.classList.remove("hidden");
      finalResult.classList.add("opacity-100");
    }, 400 * stepDivs.length + 300);
  }
}
