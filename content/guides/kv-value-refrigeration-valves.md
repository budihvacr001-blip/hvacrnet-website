---
slug: kv-value-refrigeration-valves
status: published
lang: en
date: 2026-12-03
related_products:
  - url: /products/valves/ball-valves/
    backlink: true
  - url: /products/valves/ball-valves/manual-ball-valve-full-bore/
    backlink: true
  - url: /products/valves/ball-valves/electric-ball-valve-full-bore/
    backlink: true
  - url: /products/valves/ball-valves/manual-ball-valve-reduced-bore/
    backlink: true
  - url: /products/valves/ball-valves/co2-ball-valve-120bar/
    backlink: true
  - url: /products/valves/thermal-expansion-valves/
    backlink: true
related_guides: []
faq: []
---

# Understanding Kv Value in Refrigeration Valves

## SEO Meta

- Slug: /guides/kv-value-refrigeration-valves/
- Meta Title: Kv Value Explained: Kv vs Cv and Sizing | HVACR NET
- Meta Description: Kv value explained with Kv vs Cv conversion, flow calculations and full-bore comparisons to help you size refrigeration valves without excess pressure drop.
- H1: Understanding Kv Value in Refrigeration Valves

## Article Body

Two valves can have the same ODF connection and very different flow capacity. One may pass the design flow with modest pressure loss, while the other becomes a restriction that affects evaporator performance. Kv helps expose that difference, provided you understand what its water-based definition measures and where a more specific refrigerant-sizing method is required.

In a refrigeration catalog, Kv is useful for comparing open-valve flow resistance and checking whether a passage is adequate. It does not replace refrigerant capacity tables, pressure-temperature ratings, solenoid differential-pressure limits or sound piping design. Treat it as one part of selection, not a universal rating of valve quality.

## Kv Value Explained: The Basic Definition

Kv is a valve flow coefficient based on water. Under the metric definition published by the Fluid Controls Institute, it is the flow of water at 5–30°C, expressed in cubic metres per hour (m³/h), through a valve at a specified opening when the static pressure difference across the valve is 1 bar. Where a catalog gives one Kv for an on-off ball valve, it normally describes the fully open valve; confirm the manufacturer's convention rather than assuming an opening position.

The 1 bar in that definition is a reference condition for the coefficient, not a recommended design pressure drop for a refrigeration circuit. Many systems need a much smaller loss to protect suction pressure, liquid subcooling or defrost performance. The allowable drop must come from the system's pressure-loss budget.

At the same reference conditions, a valve with Kv 10 passes twice the reference water flow of a valve with Kv 5. That does not mean it delivers twice the refrigeration capacity. Refrigerant density, phase, temperature, pressure, flashing and the refrigerating cycle all affect the relationship between volumetric flow and cooling duty.

## Kv vs Cv: Same Idea, Different Units

Cv is the related coefficient commonly used with US customary units. Its usual definition is US gallons per minute of water at 60°F with a pressure difference of 1 psi across the valve. Because Kv and Cv use different volume and pressure units, their numerical values differ even when they describe the same valve.

Use these conversions:

• Cv ≈ 1.156 × Kv
• Kv ≈ 0.865 × Cv

Thus, Kv 10 corresponds to Cv approximately 11.56, while Cv 20 corresponds to Kv approximately 17.3. Keep the coefficient name and units in every selection sheet; a column labelled only "flow coefficient" makes unit errors easy.

Do not insert Cv into a Kv formula without converting it first. The conversion changes the unit convention; it does not correct for refrigerant type, phase or operating condition.

## The Basic Liquid-Flow Relationship

For a suitable single-phase, non-flashing liquid application within the validity of the basic coefficient equation:

Q = Kv × √(Δp / SG)

Where:

• Q is volumetric flow in m³/h.
• Kv is the catalog flow coefficient, whose numerical value is based on the water-flow definition above.
• Δp is pressure drop across the valve in bar.
• SG is liquid specific gravity—density relative to water—using the reference convention of the calculation method.

Rearranged for selection:

Required Kv = Q × √(SG / Δp)

For a simple water example, suppose Q is 6 m³/h, the allowable valve pressure drop is 0.25 bar and SG is 1.00. The calculated required Kv is 12. A selected valve must meet the requirement under the applicable sizing method, but adding an arbitrary margin is not a substitute for checking actuation, control behavior and the complete circuit.

The equation also shows why the pressure-drop assumption matters. A smaller allowable Δp increases the required Kv. Allowing a larger Δp can reduce the required coefficient, but the circuit must then tolerate that additional restriction. The objective is not the smallest valve that can theoretically pass the flow; it is a valve that passes the required flow within an acceptable system loss.

## Where the Basic Equation Stops

This basic liquid relationship is not a universal gas or refrigerant equation. Viscosity, non-turbulent flow, attached fittings, cavitation, flashing and choked flow can require correction factors, a limiting condition or a different sizing method. Do not apply the equation unchanged to:

• suction or discharge vapor;
• hot gas;
• flashing liquid or another two-phase mixture;
• liquid or gas flow at a choked-flow limit.

IEC 60534-2-1 distinguishes equations for incompressible and compressible fluids, and its compressible-flow equations are not intended for multiphase mixtures. For refrigeration vapor, flashing or two-phase duty, use the valve manufacturer's refrigerant-specific data or a validated engineering method for the actual conditions.

## Why Connection Size Does Not Determine Kv

Connection size tells you which tube or pipe fits the valve. Kv describes the resistance of the flow path between those connections. The fluid may pass through a full ball opening, a reduced ball port, a small solenoid orifice, a pilot passage, a curved body gallery or a seat with limited lift. Each feature affects resistance.

ODF adds another possible misunderstanding. An ODF solder size identifies the copper-tube connection by tube outside diameter. It is not a direct statement of the valve's clear internal diameter. A 7/8-inch ODF connection therefore does not guarantee a 7/8-inch unobstructed passage through the valve.

Even within one valve type, models with similar end connections can have different internal passages. Across valve types, the difference can be greater. A full-bore manual ball valve is designed for a low-resistance open passage; a solenoid valve must also incorporate a seat and actuation arrangement. Compare the published coefficient for the exact model rather than inferring Kv from body length, connection OD, weight or series name.

## Full Bore vs Reduced Bore

A full-bore, or full-port, ball valve does not use the deliberately reduced ball opening found in a standard- or reduced-port design. A reduced-bore valve has a smaller opening through the ball than the adjoining pipe passage. Other factors being equal, that reduction adds flow resistance, lowers Kv and increases pressure drop at a given flow.

| Feature | Full-bore ball valve | Reduced-bore ball valve |
| --- | --- | --- |
| Ball opening | Not deliberately reduced relative to the adjoining passage | Smaller than the adjoining pipe passage |
| Flow resistance | Generally lower | Generally higher |
| Kv at a comparable connection size | Generally higher | Generally lower |
| Potential fit | Duties where avoidable pressure loss is especially important | Duties where verified pressure drop and capacity are acceptable |
| Selection caution | Full bore does not mean zero pressure drop | Connection OD alone cannot establish capacity |

Full bore is often preferred where every avoidable pressure loss matters, especially in suction lines. Excess suction-line loss reduces the pressure available at the compressor and can penalize capacity and efficiency. In a liquid line, unnecessary loss can contribute to flashing if the remaining subcooling cannot accommodate static and frictional losses.

Reduced bore is not automatically wrong. It can be suitable when the exact model's calculated pressure drop and refrigerant capacity fit the application. Neither construction eliminates all losses: valve geometry, fittings and flow conditions still determine the actual pressure drop.

The [refrigeration ball valve range](https://hvacrnet.com/products/valves/ball-valves/) includes both approaches. A full-bore isolation valve and a reduced-bore service valve can coexist on the same equipment because their functions and allowable losses differ.

## What Verified Series Ratings Can Tell You

Catalog ranges are useful for shortlisting, but only when the numbers are attached to the correct series and model table. The following examples also show why a family maximum must not be treated as the rating of every connection size.

## HBC Manual Full-Bore Ball Valves

The [HBC manual full-bore ball valve series](https://hvacrnet.com/products/valves/ball-valves/manual-ball-valve-full-bore/) lists 16 models with connection sizes from 1/4 to 3-1/8 inch. Its catalog Kv values span 2–700 m³/h. The page describes bidirectional flow, argon-arc-welded construction and versions with or without a charging port. Kv 700 belongs to HBC-79A; it is not a family-wide value for every size.

## DQF Electric Full-Bore Ball Valves

The [DQF electric full-bore ball valve series](https://hvacrnet.com/products/valves/ball-valves/electric-ball-valve-full-bore/) lists 11 models from 3/8 to 3-1/8 inch, with Kv values from 5.7 to 200 m³/h. Those limits describe the listed range. Selection still requires the exact model row and checks of pressure, temperature, electrical version and installation requirements.

## QFT Reduced-Bore Ball Valves

The [QFT reduced-bore ball valve series](https://hvacrnet.com/products/valves/ball-valves/manual-ball-valve-reduced-bore/) has ten basic size codes, from QFT-6 through QFT-54. The table presents QFT and QFT-V versions for each size; QFT-V identifies the version with a charging port. These are ten basic sizes, not a statement that there are only ten orderable variants.

The QFT selection table does not publish a Kv column. A series-wide Kv range therefore should not be inferred from its connection dimensions. Use manufacturer flow data for the exact model if a Kv-based calculation is required.

## QF-CO₂ High-Pressure Ball Valves

The [QF-CO₂ ball valve series](https://hvacrnet.com/products/valves/ball-valves/co2-ball-valve-120bar/) lists eight models, from QF12-CO2 through QF54-CO2. Its table gives welding-end outside diameters from 12 to 56.3 mm and Kv values from 10 to 200 m³/h. The stated maximum working pressure is 12 MPa, equivalent to 120 bar.

That pressure rating is a component limit, not an allowable valve pressure drop and not a substitute for checking the complete CO₂ system design. Use the exact model row for both connection dimensions and Kv, and verify refrigerant, temperature and pressure requirements separately.

Do not compare series maximum Kv values as though they occurred at the same size, pressure class or construction. A larger maximum does not by itself make one series more suitable for a particular circuit.

## A Workable Kv Checking Procedure

1. Define the Fluid at the Valve Inlet

Record the refrigerant and whether the valve sees single-phase liquid or vapor. For liquid, establish inlet temperature, pressure and density. Check available subcooling and whether flashing could begin inside or immediately after the valve. For vapor, use a compressible-flow or manufacturer refrigerant method rather than the basic liquid equation.

If conditions vary, evaluate the operating cases that create the limiting flow and differential-pressure requirements. A convenient midpoint may hide a high-load or low-differential case.

2. Establish Required Volume Flow

If the available cycle calculation gives refrigerant mass flow in kg/h, convert it to inlet volumetric flow for an applicable single-phase liquid calculation with:

Q = mass flow / liquid density

Using kg/h divided by kg/m³ gives m³/h. Cooling capacity alone is not volumetric flow. The refrigerant's enthalpy difference and the actual cycle conditions are needed to derive mass flow from capacity, which is one reason manufacturer selection tables and validated software are useful.

3. Set an Allowable Pressure Drop

Assign the valve only the pressure loss the circuit can afford. Include piping, fittings, filter-drier, distributor and other restrictions in the overall assessment. Check maximum required flow and part-load conditions where stable valve operation matters.

For a servo- or pilot-operated solenoid valve, separately check the minimum differential required to open and keep open the main element. Kv can indicate adequate open flow while the valve still fails to operate at a low system differential.

4. Calculate or Use Refrigerant-Specific Data

For suitable single-phase liquid duty, calculate required Kv from volume flow, specific gravity and allowable Δp, staying within the equation's limits. For refrigerant-specific selection, use the exact valve manufacturer's tables or validated software and confirm that the rating conditions match the application. Apply corrections only where the documentation defines them.

Then select a model whose published Kv or corrected refrigerant capacity meets the requirement. Check maximum working pressure, temperature range, refrigerant compatibility, connection and actuation as separate requirements. Kv does not compensate for a failure in any of them.

5. Recheck the Installed System

After commissioning, compare operating pressures and temperatures with the design. An unexpected restriction can come from a blocked strainer, an undersized drier, poor brazing, an incorrectly seated solenoid or another valve—not only the component just sized. Locate the pressure-drop source before replacing a valve solely with a larger connection.

## Refrigerant Is Not Water: The Limits of Direct Conversion

Water-based Kv is a standardized way to describe valve flow resistance. It is not a promise that a simple multiplier converts m³/h of water into kilograms of refrigerant, kilowatts or refrigeration tons.

For a suitable single-phase liquid refrigerant, density correction is a first step, but viscosity and possible flashing still have to be considered. Different refrigerants do not share one density or one capacity-per-volume relationship, and their properties change with temperature and pressure.

For suction vapor and hot gas, compressibility becomes central. Inlet conditions, pressure ratio and possible critical-flow behavior matter. For two-phase flow, the basic liquid equation is inadequate. Manufacturers therefore publish separate liquid, suction-vapor and hot-gas ratings for many refrigeration solenoid valves, with conditions stated for each rating basis.

The same caution applies to thermostatic expansion valves. Their nominal capacity is tied to refrigerant and rating conditions, and their function depends on superheat control. A [thermostatic expansion valve selection](https://hvacrnet.com/products/valves/thermal-expansion-valves/) cannot be reduced to matching a Kv number or a pipe connection.

## Kv in Solenoid Valve Selection

For a solenoid valve, Kv describes the open flow path. It does not establish whether the coil can open the valve against the installed differential, whether a servo mechanism has enough differential to operate or whether the valve meets the required closing function.

Keep these checks separate:

• published Kv or refrigerant-specific capacity;
• minimum opening differential for the exact operating principle;
• MOPD for the specified valve-and-coil combination;
• maximum working pressure and media-temperature range;
• refrigerant compatibility and the required liquid, suction or hot-gas rating;
• normally closed or normally open function and electrical specification.

Direct-operated and servo-operated designs can have different minimum-differential requirements. Do not transfer a numerical minimum from one model to an entire valve type. Likewise, a larger coil may change the permitted opening differential, but it does not turn the same hydraulic passage into a higher-Kv passage.

## Common Kv Errors and Better Checks

| Error | Why it misleads | Better practice |
| --- | --- | --- |
| Treating Kv as refrigeration capacity | Water flow is not cooling duty | Establish refrigerant flow and use condition-specific capacity data |
| Mixing Kv and Cv numbers | Their unit conventions differ | Convert with Cv ≈ 1.156 × Kv or Kv ≈ 0.865 × Cv |
| Assuming equal connection OD means equal Kv | Internal ports, seats and passages differ | Compare exact model coefficients |
| Using 1 bar as the design pressure drop | It is the coefficient's reference condition | Set an allowable system pressure loss |
| Applying the basic liquid equation to vapor, flashing or choked flow | Compressibility, phase change or a flow limit is ignored | Use the appropriate compressible or refrigerant-specific method |
| Treating full bore as zero pressure drop | Every real passage has loss | Calculate or verify pressure drop at the actual flow |
| Comparing only series maximum Kv | Maxima can belong to different sizes and constructions | Compare the actual selected model rows |
| Ignoring solenoid minimum differential or MOPD | Open-flow capacity does not prove reliable actuation | Check the exact valve-and-coil data |

## Summary

Kv describes water flow capacity at a defined 1 bar reference pressure difference, while Cv expresses a related coefficient in US customary units. Convert between them correctly, then move beyond units: establish refrigerant phase, required flow and allowable pressure drop before selecting a valve. Use the basic liquid equation only within its limits, and use refrigerant-specific methods for vapor, flashing or two-phase duty.

Full bore generally reduces resistance, but never means zero pressure drop; reduced bore can still be suitable when verified. Connection size never replaces the exact model's Kv, and no Kv calculation replaces refrigerant, pressure, temperature or solenoid operating checks.

## Internal Link Checklist

| Anchor text | Target URL | Placement |
| --- | --- | --- |
| refrigeration ball valve range | https://hvacrnet.com/products/valves/ball-valves/ | Full Bore vs Reduced Bore |
| HBC manual full-bore ball valve series | https://hvacrnet.com/products/valves/ball-valves/manual-ball-valve-full-bore/ | HBC Manual Full-Bore Ball Valves |
| DQF electric full-bore ball valve series | https://hvacrnet.com/products/valves/ball-valves/electric-ball-valve-full-bore/ | DQF Electric Full-Bore Ball Valves |
| QFT reduced-bore ball valve series | https://hvacrnet.com/products/valves/ball-valves/manual-ball-valve-reduced-bore/ | QFT Reduced-Bore Ball Valves |
| QF-CO₂ ball valve series | https://hvacrnet.com/products/valves/ball-valves/co2-ball-valve-120bar/ | QF-CO₂ High-Pressure Ball Valves |
| thermostatic expansion valve selection | https://hvacrnet.com/products/valves/thermal-expansion-valves/ | Refrigerant Is Not Water: The Limits of Direct Conversion |