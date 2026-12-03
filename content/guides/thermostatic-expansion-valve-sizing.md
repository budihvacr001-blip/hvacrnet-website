---
slug: thermostatic-expansion-valve-sizing
status: published
lang: en
date: 2026-12-02
related_products:
  - url: /products/valves/thermal-expansion-valves/
    backlink: true
  - url: /products/valves/thermal-expansion-valves/ter-universal-txv/
    backlink: true
  - url: /products/valves/thermal-expansion-valves/trf-heavy-duty-txv/
    backlink: true
  - url: /products/valves/thermal-expansion-valves/tf-replaceable-orifice/
    backlink: true
related_guides: []
faq: []
---

# Thermostatic Expansion Valve Sizing Guide: Capacity, Superheat and Selection

## SEO Meta

- Slug: /guides/thermostatic-expansion-valve-sizing/
- Meta Title: TXV Sizing Guide: Capacity & Superheat | HVACR NET
- Meta Description: Select a thermostatic expansion valve by load, refrigerant, conditions and equalizer type, then commission superheat with reliable field measurements.
- H1: Thermostatic Expansion Valve Sizing Guide: Capacity, Superheat and Selection

## Article Body

A thermostatic expansion valve (TXV) is a modulating metering device, not a pipe fitting with a universal tonnage rating. The selected assembly must pass the required refrigerant flow at the actual operating conditions while maintaining stable evaporator outlet superheat. Capacity, refrigerant, equalization, thermostatic charge and connections all have to match.

For TXV sizing, start with the evaporator duty at its design conditions. Do not start with the suction-line diameter, compressor horsepower or the size of the valve that was removed. Those details may be useful checks, but none of them defines the required expansion valve capacity.

## What the Valve Is Actually Controlling

A TXV regulates liquid refrigerant flow into a direct-expansion evaporator in response to superheat at the sensing location. The sensing bulb responds to suction-line temperature, while the equalizer provides the pressure reference needed for valve control. Together, these signals allow the valve to vary refrigerant feed as the evaporator load changes.

A TXV does not create cooling capacity. If the compressor is weak, the condenser is dirty, the liquid line is restricted or the evaporator airflow is poor, opening the valve further will not repair the underlying fault. It also does not protect a compressor under every abnormal condition. Refrigerant charge, airflow, defrost, piping and controls still have to be correct.

This distinction matters during selection. A larger valve cannot compensate for insufficient liquid pressure or flash gas upstream. A different orifice cannot correct a control problem caused by a poorly mounted sensing bulb or an obstructed equalizer line.

## Superheat: The Measurement Behind the Decision

Superheat is the difference between the actual refrigerant vapor temperature and its saturation temperature at the measured pressure:

Superheat = suction-line temperature at the sensing location − saturation temperature corresponding to the measured pressure

Measure suction pressure at or near the sensing-bulb location and convert it to saturation temperature using the correct refrigerant pressure-temperature data and the equipment manufacturer's procedure. Measure the suction-line temperature at the bulb location with a reliable probe on clean metal. The pressure and temperature readings should represent the same location and operating state.

A pressure reading at the compressor combined with a temperature reading at the evaporator outlet can be misleading because suction-line pressure drop is ignored. Take measurements after the equipment has reached a stable operating condition. Readings captured during pull-down, with doors open, or during defrost recovery are not reliable adjustment references.

There is no single operating-superheat target that fits every evaporator and application. Use the equipment manufacturer's target at the specified load and operating conditions. Also distinguish that target from the factory static superheat setting printed in a valve catalog: the factory setting is a valve characteristic, not a universal field commissioning value.

## Why High and Low Superheat Both Deserve Attention

High superheat can be associated with an undersized valve, low refrigerant charge, a restricted filter-drier, excessive liquid-line pressure loss, flash gas or a sensing-element problem. Low superheat can be associated with an oversized valve, poor bulb contact, incorrect bulb insulation, an equalizer fault, valve-seat damage or operating transients.

These readings are symptoms, not stand-alone diagnoses. Check suction pressure, liquid pressure, subcooling, evaporator air or water flow, frost pattern and operating conditions before touching the adjustment stem. Adjusting a TXV to hide low charge or a restricted liquid supply does not remove the underlying fault.

## Expansion Valve Capacity: Select It at Real Conditions

For unit conversion, one refrigeration ton (TR) is approximately 3.517 kW of cooling. That conversion describes the load; it does not by itself identify the correct nominal valve. Published TXV capacity depends on the refrigerant, evaporating temperature, liquid temperature or subcooling, condensing conditions and the pressure drop available across the valve.

A valve described as 10 TR under one rating condition will not necessarily deliver 10 TR in another system. Liquid-line accessories, vertical lift, a distributor and nozzle assembly, and other circuit losses can change the net pressure differential available to the valve. Use the manufacturer's selection table or software for the exact valve family and rating basis.

The product range in a catalog is a shortlisting tool, not the final calculation. The [thermostatic expansion valve range](https://hvacrnet.com/products/valves/thermal-expansion-valves/) includes different capacities, connections and service constructions, but each selection still has to match the application.

## A Practical Six-Step Sizing Method

1. Establish the evaporator load. Use the required duty at the design evaporating temperature, not compressor horsepower or a rounded equipment model number. Include pull-down requirements when the equipment manufacturer sizes the expansion device for them.

2. Confirm the refrigerant. Use the refrigerant specified for the equipment and verify that the valve body, thermostatic charge, temperature range and pressure rating are intended for it. Do not select an R410A application from an R22 capacity table.

3. Set the rating conditions. Record evaporating temperature, liquid temperature entering the valve, condensing temperature where required and available pressure differential. Check the liquid condition at the valve inlet, including subcooling and possible flashing.

4. Allow for circuit losses. Liquid-line accessories, interconnecting piping, a distributor, nozzle tubes and evaporator circuits affect the pressure available for refrigerant flow. Where the manufacturer provides a combined valve-and-distributor selection, use it rather than treating the valve as an isolated component.

5. Check design and part-load control. An undersized valve can starve the coil at peak load. An excessively oversized valve may operate too close to its seat and produce unstable feeding. Do not add an arbitrary capacity margin on top of an already corrected selection.

6. Verify the complete assembly. Confirm equalizer type, connection style and size, thermostatic charge, temperature range, maximum working pressure, MOP option, flow direction and any required distributor nozzle. Check installation orientation and service access as well.

A completed selection should identify a specific valve model, refrigerant, charge, orifice where applicable, connections and rating conditions—not simply "an 8 TR valve for an 8 TR coil."

## Internal vs External Equalizer

The equalizer choice determines where the valve senses evaporator pressure. An internally equalized valve references pressure near the valve outlet, effectively the evaporator inlet. An externally equalized valve senses pressure near the evaporator outlet or sensing-bulb location through a separate connection.

When there is meaningful pressure drop through the evaporator, inlet pressure is higher than the pressure near the bulb. An internally equalized valve can therefore use a closing pressure that does not represent conditions at the sensing location, potentially causing excessive superheat and poor evaporator utilization.

| Feature | Internal equalizer | External equalizer |
| --- | --- | --- |
| Pressure reference | Near valve outlet / evaporator inlet | Near evaporator outlet or bulb through an equalizer line |
| Typical fit | Simple coil with negligible pressure drop | Coil with a distributor, multiple circuits or documented pressure drop |
| Installation | No separate equalizer tube | Requires a correctly located, leak-free and unobstructed connection |
| Selection risk | Used on a high-drop coil because it looks simpler | Equalizer omitted, restricted or connected incorrectly |

Use external equalization where the coil or valve manufacturer requires it, particularly where a refrigerant distributor or meaningful evaporator pressure drop is present. Do not rely on one universal pressure-drop threshold for every application; use the coil data and the valve manufacturer's selection instructions.

For the [TER/TERW thermostatic expansion valve series](https://hvacrnet.com/products/valves/thermal-expansion-valves/ter-universal-txv/), the Hongsen model-selection tables make the distinction explicit: TER rows are internally equalized and list metric threaded connections, while TERW rows are externally equalized and list SAE flare inlet and outlet connections with a separate 1/4 SAE equalizer connection. Ratings and dimensions vary by refrigerant and model, so select from the exact model row rather than assigning one family-wide tonnage or connection size to every version.

## Match the Refrigerant and the Thermostatic Charge

Expansion valves are not universal metering holes. Refrigerants differ in pressure, density and capacity, and the sensing element is designed for a particular refrigerant or application range. A superheat adjustment cannot turn a valve intended for one refrigerant into a correctly selected assembly for another.

The [TRFW thermostatic expansion valve series](https://hvacrnet.com/products/valves/thermal-expansion-valves/trf-heavy-duty-txv/) is listed in the Hongsen catalog with externally equalized models and model-specific threaded connection sizes. Its R410A nominal-capacity table spans 3.5–52 TR under the catalog's stated rating conditions. Other refrigerants have different capacity ratings, so the family maximum is not a universal rating for every model.

R410A also operates at substantially higher pressure than legacy R22 systems. Similar physical dimensions do not demonstrate equal pressure suitability. On a refrigerant retrofit, verify the valve, thermostatic charge, fittings and other system components rather than carrying the old TXV across by default.

## MOP and Bi-Flow Checks

Where a heat pump or reverse-cycle system requires bidirectional operation, do not infer suitability from the valve body or connection style. The Hongsen catalog limits its stated bi-flow suitability for TRFW and TER/TERW to versions without MOP. Confirm the exact model, thermostatic charge and permitted flow direction before ordering.

## Flare and ODF Connections

SAE flare connections allow mechanical assembly and can simplify replacement, but they require correctly prepared tubing, clean sealing surfaces and proper tightening. ODF solder connections avoid a flare joint and are common on original equipment, but installation heat must be controlled. Protect the valve body, power element and internal parts according to the valve instructions, and direct the flame away from the assembly.

Connection size still matters for installation and pressure loss, but it does not override capacity selection. A valve with a 7/8-inch connection is not automatically suitable for a load associated with 7/8-inch suction piping.

## Replaceable-Orifice vs Fixed-Selection Construction

A replaceable-orifice TXV allows the metering element to be changed without replacing every part of the valve assembly. This can be useful on service fleets and applications where several close capacity steps must be stocked without carrying many complete valves.

The [TF/TFW replaceable-orifice TXV series](https://hvacrnet.com/products/valves/thermal-expansion-valves/tf-replaceable-orifice/) uses an interchangeable orifice assembly. The Hongsen catalog lists eight orifice codes—X#, 0#, 1#, 2#, 3#, 4#, 5# and 6#—and a series nominal-capacity span of 0.09–6.5 TR (0.32–22.9 kW) across its listed refrigerants. These are family limits at the catalog's stated nominal conditions, not the rating of every refrigerant-and-orifice combination. Use the refrigerant-specific table and the actual application conditions for selection.

A fixed-selection valve is straightforward when the equipment duty is stable and the correct model is known. A replaceable design is useful when capacity changes or service inventory matter; it is not automatically superior on every installation. In either construction, the valve still has to match the refrigerant, equalizer and operating conditions.

Before changing an orifice, confirm that the existing valve is actually the limiting component. If the liquid line contains flash gas or the distributor is restricted, a larger orifice will not restore stable feeding.

## Installation and Superheat Commissioning

Mount the valve in the orientation and flow direction specified by its instructions. Install the sensing bulb at the specified location close to the evaporator outlet, on a clean suction-line surface and in the orientation required by the valve manufacturer. Clamp it firmly for reliable thermal contact and insulate it where surrounding air could influence the reading. Follow the manufacturer's drawing for bulb and external-equalizer positions rather than applying a clock position from another valve model.

Keep the capillary tube secured so vibration does not fatigue it, and avoid sharp bends. Make the external equalizer connection leak-free and unobstructed. After brazing or mechanical assembly, leak-test and evacuate the system using practices suitable for the refrigerant and equipment.

During commissioning, allow the load to stabilize before evaluating superheat. If adjustment is required, follow the valve manufacturer's procedure, make one small change at a time and allow the system to stabilize between changes. Record the final pressure, temperature, calculated superheat, operating conditions and adjustment position so the next technician has a baseline.

## Common TXV Selection Mistakes

| Mistake | What can happen in the field | Better check |
| --- | --- | --- |
| Matching valve TR directly to compressor HP | The coil is starved or overfed at actual conditions | Establish evaporator duty and use corrected valve-capacity data |
| Choosing by suction-line OD | The connection fits, but the capacity does not | Select by refrigerant flow and operating conditions, then confirm connections |
| Treating a family capacity limit as every model's rating | The wrong refrigerant or orifice is selected | Use the exact refrigerant, model and orifice table |
| Ignoring distributor and circuit pressure drop | The available valve pressure differential is overestimated | Select the valve and distributor as a system |
| Using internal equalization where external is required | The valve references an unsuitable pressure | Follow the coil and valve manufacturer's equalizer requirements |
| Adding a large arbitrary capacity margin | Feeding becomes unstable, especially at part load | Check both design and minimum-load behavior |
| Treating factory static superheat as a universal target | The valve is adjusted without a valid application reference | Use the equipment target and stable field measurements |
| Replacing only an orifice to fix every feed problem | Restriction, flash gas or a sensing fault remains | Test liquid supply and sensing conditions first |

Another frequent mistake is condemning a valve because the frost pattern looks unusual immediately after start-up. Pull-down, defrost recovery and changing box temperature create different feeding conditions. Diagnose at a defined operating state and compare readings with the equipment design.

## Summary

Good TXV sizing follows a sequence: establish evaporator duty, confirm the refrigerant, correct capacity for actual temperatures and pressure drop, choose equalization from the coil and valve requirements, and verify the complete assembly. Commission superheat from stable pressure and temperature readings and the equipment manufacturer's target—not from habit or a catalog factory setting. Capacity ranges and replaceable-orifice options then become useful selection tools rather than guesses on a catalog page.

## Internal Link Checklist

| Anchor text | Target URL | Placement |
| --- | --- | --- |
| thermostatic expansion valve range | https://hvacrnet.com/products/valves/thermal-expansion-valves/ | Expansion Valve Capacity: Select It at Real Conditions |
| TER/TERW thermostatic expansion valve series | https://hvacrnet.com/products/valves/thermal-expansion-valves/ter-universal-txv/ | Internal vs External Equalizer |
| TRFW thermostatic expansion valve series | https://hvacrnet.com/products/valves/thermal-expansion-valves/trf-heavy-duty-txv/ | Match the Refrigerant and the Thermostatic Charge |
| TF/TFW replaceable-orifice TXV series | https://hvacrnet.com/products/valves/thermal-expansion-valves/tf-replaceable-orifice/ | Replaceable-Orifice vs Fixed-Selection Construction |