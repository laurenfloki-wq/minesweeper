import type { ProjectType, TradeCategory } from "@/config/tradeCategories";

/**
 * Trade-sequencing knowledge pack, v1 (Section 6.2).
 *
 * This is the single source of truth for the "order of trades" logic per
 * project type. It feeds BOTH:
 *  - the deterministic fallback scope assembler (src/lib/scope/fallback.ts),
 *    which must keep the app functional with the LLM down, and
 *  - the MAL prompt (src/lib/mal/prompts/scope.v1.ts), which renders it to
 *    text so the model structures scopes consistently with it.
 *
 * Hold points (e.g. waterproofing inspection) are regulatory or quality
 * gates that must not be scheduled past.
 */
export const SEQUENCING_PACK_VERSION = "v1" as const;

export interface TemplateTask {
  title: string;
  description: string;
  trade_tag: TradeCategory;
  hold_point?: boolean;
}

export interface TemplatePhase {
  name: string;
  tasks: TemplateTask[];
}

export interface TemplateDecision {
  decision: string;
  deadline_note: string;
  /** 1-based index of the phase the decision must precede */
  before_phase_index: number;
}

export interface ScopeTemplate {
  phases: TemplatePhase[];
  decisions: TemplateDecision[];
  inclusions: string[];
  exclusions: string[];
  assumptions: string[];
}

export const SCOPE_TEMPLATES: Record<ProjectType, ScopeTemplate> = {
  bathroom: {
    phases: [
      {
        name: "Strip-out and demolition",
        tasks: [
          { title: "Strip out fixtures and finishes", description: "Remove vanity, toilet, screens, tiles and floor coverings; protect drains and cap services.", trade_tag: "demolition" },
          { title: "Dispose of demolition waste", description: "Skip bin hire and lawful disposal of strip-out material.", trade_tag: "demolition" },
        ],
      },
      {
        name: "Rough-in services",
        tasks: [
          { title: "Plumbing rough-in", description: "Relocate or renew water and waste points to the new layout before wall linings close.", trade_tag: "plumber" },
          { title: "Electrical rough-in", description: "Cabling for lighting, exhaust fan, heated towel rail and power points.", trade_tag: "electrician" },
          { title: "Carpentry adjustments", description: "Wall framing changes, niches and recessed fittings support.", trade_tag: "carpenter" },
        ],
      },
      {
        name: "Waterproofing",
        tasks: [
          {
            title: "Waterproof wet areas",
            description: "Membrane to floor and walls per AS 3740 zones; performed by a licensed or accredited applicator.",
            trade_tag: "waterproofer",
            hold_point: true,
          },
        ],
      },
      {
        name: "Screed and tiling",
        tasks: [
          { title: "Screed floor to falls", description: "Sand-cement screed graded to floor waste.", trade_tag: "tiler" },
          { title: "Tile floor and walls", description: "Lay selected tiles, grout and silicone junctions.", trade_tag: "tiler" },
        ],
      },
      {
        name: "Fit-off",
        tasks: [
          { title: "Plumbing fit-off", description: "Install vanity, tapware, toilet, shower fittings; commission and test.", trade_tag: "plumber" },
          { title: "Electrical fit-off", description: "Install lights, fan, accessories; test and certify.", trade_tag: "electrician" },
          { title: "Install shower screen and mirrors", description: "Measure, supply and fit glazing.", trade_tag: "glazier" },
        ],
      },
      {
        name: "Paint and finish",
        tasks: [{ title: "Paint ceiling and untiled walls", description: "Mould-resistant paint system for wet areas; final clean.", trade_tag: "painter" }],
      },
    ],
    decisions: [
      { decision: "Select tiles, tapware and vanity", deadline_note: "Tile thickness affects screed heights and waterproofing details, so selections are needed before waterproofing is booked.", before_phase_index: 3 },
      { decision: "Confirm final layout (fixture positions)", deadline_note: "Layout locks in at plumbing rough-in; moving fixtures later means rework.", before_phase_index: 2 },
      { decision: "Choose shower screen style", deadline_note: "Screen type affects tiling setout and hob details.", before_phase_index: 4 },
    ],
    inclusions: ["Strip-out and disposal", "New waterproofing to wet areas", "Supply and lay of wall and floor tiles", "Plumbing and electrical rough-in and fit-off", "Painting of ceiling and untiled surfaces"],
    exclusions: ["Structural alterations beyond nominated wall changes", "Asbestos removal if discovered (separate licensed contractor)", "Window replacement", "Fixtures and fittings unless itemised"],
    assumptions: ["Existing drainage locations are serviceable", "Subfloor and framing are sound once exposed", "Standard ceiling height and access"],
  },

  kitchen: {
    phases: [
      {
        name: "Strip-out",
        tasks: [
          { title: "Remove existing cabinetry and appliances", description: "Strip out benchtops, cabinets, splashback; cap services.", trade_tag: "demolition" },
        ],
      },
      {
        name: "Services rough-in",
        tasks: [
          { title: "Plumbing rough-in", description: "Sink, dishwasher and fridge water points to new layout.", trade_tag: "plumber" },
          { title: "Electrical rough-in", description: "Circuits for oven, cooktop, rangehood ducting, power and lighting.", trade_tag: "electrician" },
        ],
      },
      {
        name: "Cabinetry installation",
        tasks: [
          { title: "Install cabinets", description: "Base and overhead cabinets levelled and fixed.", trade_tag: "cabinet_maker" },
          { title: "Template and install benchtops", description: "Benchtop templating after carcasses are set; installation on return.", trade_tag: "cabinet_maker" },
        ],
      },
      {
        name: "Splashback and fit-off",
        tasks: [
          { title: "Install splashback", description: "Tile or panel splashback after benchtops.", trade_tag: "tiler" },
          { title: "Plumbing fit-off", description: "Connect sink, tapware, dishwasher; test.", trade_tag: "plumber" },
          { title: "Electrical fit-off", description: "Connect appliances, install lighting; test and certify.", trade_tag: "electrician" },
        ],
      },
      {
        name: "Paint and finish",
        tasks: [{ title: "Patch and paint", description: "Make good walls and ceiling; final clean.", trade_tag: "painter" }],
      },
    ],
    decisions: [
      { decision: "Finalise kitchen layout and appliance list", deadline_note: "Cabinet manufacture and service rough-ins depend on exact appliance dimensions.", before_phase_index: 2 },
      { decision: "Select benchtop material and colour", deadline_note: "Stone benchtops have manufacturing lead times of 2-4 weeks after templating.", before_phase_index: 3 },
      { decision: "Choose splashback finish", deadline_note: "Splashback follows benchtop installation; selection needed to avoid delay.", before_phase_index: 4 },
    ],
    inclusions: ["Strip-out and disposal", "New cabinetry and benchtops", "Plumbing and electrical rough-in and fit-off", "Splashback", "Painting of affected surfaces"],
    exclusions: ["Appliance supply unless itemised", "Structural wall removal unless nominated", "Flooring replacement unless nominated"],
    assumptions: ["Existing floor remains or is replaced under a separate scope item", "Services are in serviceable condition"],
  },

  painting: {
    phases: [
      {
        name: "Preparation",
        tasks: [
          { title: "Protect and prepare surfaces", description: "Move/cover furniture, wash surfaces, scrape and sand, fill cracks.", trade_tag: "painter" },
          { title: "Plaster repairs", description: "Patch damaged plasterboard and set joints where required.", trade_tag: "plasterer" },
        ],
      },
      {
        name: "Painting",
        tasks: [
          { title: "Prime and undercoat", description: "Spot-prime repairs; undercoat where colour change or bare substrate.", trade_tag: "painter" },
          { title: "Apply top coats", description: "Two top coats to walls, ceilings, trims as selected.", trade_tag: "painter" },
        ],
      },
      {
        name: "Completion",
        tasks: [{ title: "Touch-ups and clean", description: "Final inspection touch-ups, remove protection, clean site.", trade_tag: "painter" }],
      },
    ],
    decisions: [
      { decision: "Confirm colour schedule per room", deadline_note: "Colours must be locked before undercoat to avoid re-priming.", before_phase_index: 2 },
    ],
    inclusions: ["Surface preparation", "Minor plaster repairs", "Undercoat and two top coats"],
    exclusions: ["Major plastering or wall relining", "Lead paint remediation if discovered", "Exterior access equipment beyond ladders unless itemised"],
    assumptions: ["Surfaces are sound after standard preparation", "Rooms can be vacated during work"],
  },

  flooring: {
    phases: [
      {
        name: "Removal and preparation",
        tasks: [
          { title: "Remove existing floor coverings", description: "Lift and dispose of existing coverings; scrape adhesive residue.", trade_tag: "flooring_installer" },
          { title: "Subfloor preparation", description: "Level compound or sheet underlay as required; repair defects.", trade_tag: "carpenter" },
        ],
      },
      {
        name: "Installation",
        tasks: [{ title: "Install new flooring", description: "Lay selected flooring with expansion allowances and trims.", trade_tag: "flooring_installer" }],
      },
      {
        name: "Completion",
        tasks: [{ title: "Fit trims and thresholds", description: "Scotia/skirting adjustments, thresholds, final clean.", trade_tag: "flooring_installer" }],
      },
    ],
    decisions: [
      { decision: "Select flooring product and direction of lay", deadline_note: "Product choice drives subfloor preparation method and acclimatisation time.", before_phase_index: 1 },
    ],
    inclusions: ["Removal and disposal of existing coverings", "Subfloor preparation", "Supply and installation of new flooring"],
    exclusions: ["Structural subfloor replacement", "Furniture removal unless arranged", "Asbestos-backed vinyl removal if discovered"],
    assumptions: ["Subfloor is structurally sound", "Moisture levels are within product tolerance"],
  },

  roof: {
    phases: [
      {
        name: "Set-up and strip",
        tasks: [
          { title: "Site protection and access", description: "Edge protection/scaffold as required; protect gardens and openings.", trade_tag: "roofer" },
          { title: "Strip existing roofing", description: "Remove existing roof covering in stages to keep the home weather-tight.", trade_tag: "roofer" },
        ],
      },
      {
        name: "Structure and battens",
        tasks: [{ title: "Repair structure and install battens", description: "Replace defective timbers; new battens to suit the roofing profile.", trade_tag: "carpenter" }],
      },
      {
        name: "New roofing",
        tasks: [
          { title: "Install sarking and new roofing", description: "Sarking, roof sheets or tiles, ridge capping and flashings.", trade_tag: "roofer" },
          { title: "Gutters and downpipes", description: "Replace guttering and connect downpipes to stormwater.", trade_tag: "plumber" },
        ],
      },
      {
        name: "Completion",
        tasks: [{ title: "Final inspection and clean", description: "Water test flashings, magnet-sweep for fasteners, remove access equipment.", trade_tag: "roofer" }],
      },
    ],
    decisions: [
      { decision: "Select roofing material and colour", deadline_note: "Material lead times and batten spacing depend on the profile chosen.", before_phase_index: 2 },
    ],
    inclusions: ["Strip and disposal of existing roofing", "New sarking, roofing, flashings", "Gutter and downpipe replacement"],
    exclusions: ["Structural rectification beyond allowance", "Solar panel removal and refit unless itemised", "Chimney or masonry repairs"],
    assumptions: ["Roof structure is generally sound", "Weather windows allow staged stripping"],
  },

  deck: {
    phases: [
      {
        name: "Footings and subframe",
        tasks: [
          { title: "Set out and footings", description: "Excavate and pour footings or install stirrups to engineer's sizes.", trade_tag: "concreter", hold_point: true },
          { title: "Build subframe", description: "Bearers and joists fixed and levelled with appropriate hardware.", trade_tag: "carpenter" },
        ],
      },
      {
        name: "Decking and balustrade",
        tasks: [
          { title: "Lay decking boards", description: "Fix decking with specified fasteners and gapping.", trade_tag: "carpenter" },
          { title: "Install balustrade and stairs", description: "Balustrade to height requirements where fall exceeds thresholds; stairs as designed.", trade_tag: "carpenter" },
        ],
      },
      {
        name: "Finish",
        tasks: [{ title: "Sand and seal", description: "Finish-sand and apply decking oil or stain.", trade_tag: "painter" }],
      },
    ],
    decisions: [
      { decision: "Choose decking material (hardwood, composite)", deadline_note: "Material drives joist spacing and fastener selection in the subframe.", before_phase_index: 1 },
    ],
    inclusions: ["Footings, subframe, decking, balustrade where required", "Finish coating"],
    exclusions: ["Roofing over deck unless nominated", "Retaining walls", "Approval fees"],
    assumptions: ["Ground conditions are standard (no rock, fill or high reactivity)", "Design complies with applicable standards once approved"],
  },

  fence: {
    phases: [
      {
        name: "Removal and set-out",
        tasks: [
          { title: "Remove existing fence", description: "Demolish and dispose of the existing fence; confirm boundary line.", trade_tag: "fencer" },
        ],
      },
      {
        name: "Posts and footings",
        tasks: [{ title: "Set posts in concrete", description: "Dig post holes, set posts plumb and to line in concrete footings.", trade_tag: "concreter" }],
      },
      {
        name: "Fencing",
        tasks: [{ title: "Install rails, infill and gates", description: "Fix rails and palings/panels; hang and latch gates.", trade_tag: "fencer" }],
      },
    ],
    decisions: [
      { decision: "Agree style and height with neighbours where shared", deadline_note: "Shared boundary fences involve notification and cost-sharing rules; agree before ordering materials.", before_phase_index: 1 },
    ],
    inclusions: ["Removal of existing fence", "New posts, rails, infill and gates"],
    exclusions: ["Retaining functions (fences are not retaining walls)", "Survey costs if the boundary is disputed"],
    assumptions: ["Boundary position is agreed or evident", "No underground services along the fence line at post depth"],
  },

  garage: {
    phases: [
      {
        name: "Slab and footings",
        tasks: [{ title: "Excavate and pour slab", description: "Cut and fill, formwork, reinforcement and concrete slab to engineer's design.", trade_tag: "concreter", hold_point: true }],
      },
      {
        name: "Structure",
        tasks: [
          { title: "Erect frame or kit structure", description: "Wall frames and roof structure erected and braced.", trade_tag: "builder" },
          { title: "Roofing and cladding", description: "Roof sheeting, wall cladding, gutters and flashing.", trade_tag: "builder" },
        ],
      },
      {
        name: "Fit-out",
        tasks: [
          { title: "Install garage door", description: "Sectional or roller door with openers.", trade_tag: "carpenter" },
          { title: "Electrical fit-out", description: "Lighting, power and door-opener circuits; certify.", trade_tag: "electrician" },
        ],
      },
    ],
    decisions: [
      { decision: "Confirm garage size, door count and slab loads", deadline_note: "Slab design and approval depend on final dimensions and use (vehicle vs workshop loads).", before_phase_index: 1 },
    ],
    inclusions: ["Slab, structure, roofing, garage door, basic electrical"],
    exclusions: ["Driveway and crossover works", "Plumbing", "Internal lining unless nominated"],
    assumptions: ["Site is accessible for concrete delivery", "Standard soil classification"],
  },

  pool: {
    phases: [
      {
        name: "Excavation and shell",
        tasks: [
          { title: "Excavate pool", description: "Dig to design profile; spoil removal.", trade_tag: "pool_builder" },
          { title: "Steel and shell", description: "Reinforcement and concrete shell or fibreglass shell placement.", trade_tag: "pool_builder", hold_point: true },
        ],
      },
      {
        name: "Plumbing and electrical",
        tasks: [
          { title: "Pool plumbing and filtration", description: "Suction, return and filtration lines; equipment pad plumbing.", trade_tag: "pool_builder" },
          { title: "Electrical and bonding", description: "Equipotential bonding, pump and lighting circuits; certify.", trade_tag: "electrician" },
        ],
      },
      {
        name: "Surrounds and barrier",
        tasks: [
          { title: "Coping and paving", description: "Coping tiles and surrounding paving or decking.", trade_tag: "concreter" },
          { title: "Install compliant pool barrier", description: "Fencing and gates to barrier standards; arrange certification.", trade_tag: "fencer", hold_point: true },
        ],
      },
      {
        name: "Finish and handover",
        tasks: [
          { title: "Interior finish and fill", description: "Render/pebble or liner finish; fill and balance water.", trade_tag: "pool_builder" },
          { title: "Landscaping reinstatement", description: "Repair lawns and gardens disturbed by works.", trade_tag: "landscaper" },
        ],
      },
    ],
    decisions: [
      { decision: "Finalise pool position and size for approval", deadline_note: "Approval and barrier design depend on siting; changes after excavation are costly.", before_phase_index: 1 },
      { decision: "Select interior finish and coping", deadline_note: "Finish selection affects shell preparation and coping setout.", before_phase_index: 3 },
    ],
    inclusions: ["Excavation, shell, filtration, electrical, coping, compliant barrier, interior finish"],
    exclusions: ["Rock excavation beyond allowance", "Extensive landscaping", "Heating unless itemised"],
    assumptions: ["Machine access to the excavation area", "No rock or groundwater at design depth"],
  },

  whole_house: {
    phases: [
      {
        name: "Strip-out and demolition",
        tasks: [{ title: "Internal strip-out", description: "Remove finishes, fixtures and nominated non-structural walls; salvage items agreed.", trade_tag: "demolition" }],
      },
      {
        name: "Structural work",
        tasks: [{ title: "Structural alterations", description: "Beams, openings and framing changes to engineer's details.", trade_tag: "builder", hold_point: true }],
      },
      {
        name: "Services rough-in",
        tasks: [
          { title: "Plumbing rough-in", description: "New wet-area and kitchen services throughout.", trade_tag: "plumber" },
          { title: "Electrical rough-in", description: "Rewire, switchboard, data and lighting circuits.", trade_tag: "electrician" },
        ],
      },
      {
        name: "Linings and wet areas",
        tasks: [
          { title: "Plasterboard and setting", description: "Wall and ceiling linings, cornice, setting.", trade_tag: "plasterer" },
          { title: "Waterproof wet areas", description: "Membrane per AS 3740; certified before tiling.", trade_tag: "waterproofer", hold_point: true },
          { title: "Tiling", description: "Wet area walls/floors and other tiled finishes.", trade_tag: "tiler" },
        ],
      },
      {
        name: "Fit-off and finishes",
        tasks: [
          { title: "Carpentry second fix", description: "Doors, skirting, architraves, shelving.", trade_tag: "carpenter" },
          { title: "Plumbing and electrical fit-off", description: "Fixtures, fittings, appliances connected and certified.", trade_tag: "plumber" },
          { title: "Painting throughout", description: "Full internal paint system.", trade_tag: "painter" },
          { title: "Floor coverings", description: "Install nominated flooring after wet trades.", trade_tag: "flooring_installer" },
        ],
      },
    ],
    decisions: [
      { decision: "Lock the floor plan and structural design", deadline_note: "Approvals and structural steel lead times sit on the critical path.", before_phase_index: 2 },
      { decision: "Select all wet-area finishes", deadline_note: "Tile selections are needed before waterproofing and screed detailing.", before_phase_index: 4 },
      { decision: "Confirm kitchen design", deadline_note: "Cabinetry manufacture typically needs 4-6 weeks before fit-off.", before_phase_index: 5 },
    ],
    inclusions: ["Strip-out, nominated structural changes, full services rough-in and fit-off, linings, waterproofing, tiling, painting, flooring"],
    exclusions: ["External works and landscaping", "Furniture and loose appliances", "Asbestos removal if discovered"],
    assumptions: ["Dwelling is vacated for the duration", "Existing structure is sound where retained"],
  },

  new_build: {
    phases: [
      {
        name: "Site and slab",
        tasks: [
          { title: "Site preparation", description: "Clear, cut and fill, service connections brought to site.", trade_tag: "builder" },
          { title: "Footings and slab", description: "Engineered footings and slab poured and cured.", trade_tag: "concreter", hold_point: true },
        ],
      },
      {
        name: "Frame and roof",
        tasks: [
          { title: "Wall and roof framing", description: "Frames stood, braced, tied down; frame inspection.", trade_tag: "carpenter", hold_point: true },
          { title: "Roofing", description: "Sarking, roof covering, fascia and gutter.", trade_tag: "roofer" },
        ],
      },
      {
        name: "Enclosure and rough-in",
        tasks: [
          { title: "Windows and external cladding", description: "Windows in, wrap and cladding to lock-up.", trade_tag: "builder" },
          { title: "Plumbing and electrical rough-in", description: "All services roughed in before linings.", trade_tag: "plumber" },
        ],
      },
      {
        name: "Linings and wet areas",
        tasks: [
          { title: "Insulation and plasterboard", description: "Insulation, linings, setting and cornice.", trade_tag: "plasterer" },
          { title: "Waterproofing and tiling", description: "Wet-area membranes certified, then tiling.", trade_tag: "waterproofer", hold_point: true },
        ],
      },
      {
        name: "Fit-out and completion",
        tasks: [
          { title: "Cabinetry and second-fix carpentry", description: "Kitchen, robes, doors, trims.", trade_tag: "cabinet_maker" },
          { title: "Fit-off and painting", description: "Services fit-off, paint system, floor coverings.", trade_tag: "painter" },
          { title: "Final inspections and handover", description: "Certifier inspections, defect walk-through, occupancy documentation.", trade_tag: "builder", hold_point: true },
        ],
      },
    ],
    decisions: [
      { decision: "Finalise plans and engage certifier", deadline_note: "Nothing starts on site without approval and insurance in place.", before_phase_index: 1 },
      { decision: "Select external materials and windows", deadline_note: "Window manufacture is a long-lead item ordered at frame stage.", before_phase_index: 2 },
      { decision: "Complete internal selections", deadline_note: "Cabinetry, tiles and fixtures need 4-8 week lead times before fit-out.", before_phase_index: 4 },
    ],
    inclusions: ["Full construction from site preparation to handover as designed"],
    exclusions: ["Land costs, approval fees, landscaping beyond allowance", "Loose furniture and appliances unless itemised"],
    assumptions: ["Serviced, accessible block with standard soil classification", "Design approved before commencement"],
  },

  extension: {
    phases: [
      {
        name: "Site and footings",
        tasks: [
          { title: "Set out and demolition interface", description: "Set out extension, remove sections of external wall/roof at the junction with protection.", trade_tag: "demolition" },
          { title: "Footings and slab or subfloor", description: "Engineered footings; slab or bearers and joists.", trade_tag: "concreter", hold_point: true },
        ],
      },
      {
        name: "Structure",
        tasks: [
          { title: "Frame and tie-in", description: "Wall/roof framing including structural tie-in to the existing dwelling.", trade_tag: "carpenter", hold_point: true },
          { title: "Roofing and cladding", description: "Roof covering matched or complementary; external cladding to lock-up.", trade_tag: "roofer" },
        ],
      },
      {
        name: "Services and linings",
        tasks: [
          { title: "Services rough-in", description: "Extend plumbing and electrical into the new area.", trade_tag: "plumber" },
          { title: "Linings", description: "Insulation, plasterboard, setting.", trade_tag: "plasterer" },
        ],
      },
      {
        name: "Fit-off and finishes",
        tasks: [
          { title: "Second-fix carpentry and fit-off", description: "Doors, trims, services fit-off.", trade_tag: "carpenter" },
          { title: "Painting and floor coverings", description: "Paint system and flooring to match or as selected.", trade_tag: "painter" },
        ],
      },
    ],
    decisions: [
      { decision: "Lock extension design and approval pathway", deadline_note: "Approval timing drives the whole programme; structural steel and windows are long-lead.", before_phase_index: 1 },
      { decision: "Select roofing and cladding to match or contrast", deadline_note: "Matching existing materials can require early sourcing.", before_phase_index: 2 },
    ],
    inclusions: ["Footings, structure, roof, cladding, services extension, linings, finishes for the new area"],
    exclusions: ["Renovation of existing rooms unless nominated", "Landscaping reinstatement beyond making safe"],
    assumptions: ["Existing structure can accept the tie-in as designed", "Services have capacity for the extension"],
  },
};

/** Render the pack as markdown text for the MAL prompt (knowledge pack). */
export function renderSequencingPack(projectType: ProjectType): string {
  const t = SCOPE_TEMPLATES[projectType];
  const lines: string[] = [`# Trade sequencing pack ${SEQUENCING_PACK_VERSION} - ${projectType}`, ""];
  t.phases.forEach((phase, i) => {
    lines.push(`## Phase ${i + 1}: ${phase.name}`);
    for (const task of phase.tasks) {
      lines.push(`- [${task.trade_tag}]${task.hold_point ? " (HOLD POINT)" : ""} ${task.title}: ${task.description}`);
    }
    lines.push("");
  });
  lines.push("## Homeowner decisions required (in order)");
  for (const d of t.decisions) {
    lines.push(`- Before phase ${d.before_phase_index}: ${d.decision} - ${d.deadline_note}`);
  }
  return lines.join("\n");
}
