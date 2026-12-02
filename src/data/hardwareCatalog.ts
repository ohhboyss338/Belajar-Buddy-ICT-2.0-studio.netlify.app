export type HardwareGroup = 'internal' | 'external';

export type HardwareCategory =
  | 'internal'
  | 'input'
  | 'dde'
  | 'output'
  | 'storage'
  | 'network';

export interface HardwareSubPartSpec {
  id: string;
  label: string;
  description: string;
  localOffset: [number, number, number];
}

export interface HardwareItemSpec {
  id: string;
  name: string;
  shortLabel: string;
  group: HardwareGroup;
  category: HardwareCategory;
  categoryLabel: string;
  syllabusCodes: string[];
  topicIds: number[];
  summary: string;
  howItWorks: string[];
  uses: string[];
  advantages: string[];
  disadvantages: string[];
  examTip: string;
  subParts: HardwareSubPartSpec[];
  soloScale: number;
  cameraOffset: [number, number, number];
}

export const HARDWARE_CATEGORY_OPTIONS: {
  id: 'all' | HardwareCategory;
  label: string;
}[] = [
  { id: 'all', label: 'All (34)' },
  { id: 'internal', label: 'Internal (11)' },
  { id: 'input', label: 'Input & Sensors (6)' },
  { id: 'dde', label: 'Direct Data Entry (4)' },
  { id: 'output', label: 'Output & Control (7)' },
  { id: 'storage', label: 'External Storage (3)' },
  { id: 'network', label: 'Networking (3)' }
];

export const HARDWARE_CATALOG: HardwareItemSpec[] = [
  // =========================================================================
  // INTERNAL HARDWARE (11 ITEMS)
  // =========================================================================
  {
    id: 'motherboard',
    name: 'Motherboard (Main Circuit Board)',
    shortLabel: 'Motherboard',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Hardware',
    syllabusCodes: ['1.1', '1.2'],
    topicIds: [1],
    summary:
      'The main printed circuit board (PCB) inside a computer that physically connects and allows communication between the CPU, RAM, ROM, expansion cards, and storage devices.',
    howItWorks: [
      'Copper bus tracks carry data, address, and control signals between the CPU socket, memory slots, and expansion slots.',
      'The chipset coordinates data flow between high-speed components (CPU, RAM, PCIe GPU) and slower I/O buses (USB, SATA, audio).',
      'Built-in power regulators step down PSU voltage for sensitive microchips, while the CMOS coin battery keeps date/time and BIOS settings.'
    ],
    uses: [
      'Houses and interconnects every internal hardware component inside desktop PCs, laptops, servers, and tablets.',
      'Provides rear I/O ports (USB, Ethernet RJ45, HDMI, audio) for external peripherals.'
    ],
    advantages: [
      'Modular sockets and slots allow easy RAM, GPU, and storage upgrades on desktop systems.',
      'Standardised form factors (ATX, Micro-ATX) ensure cross-brand compatibility.'
    ],
    disadvantages: [
      'Damage to main PCB tracks or chipset usually requires replacing the entire board.',
      'CPU socket type limits which processor generations can be installed.'
    ],
    examTip:
      'Describe the motherboard as the central PCB that connects internal components (CPU, RAM, ROM, expansion cards) via buses and sockets.',
    subParts: [
      {
        id: 'cpu-socket',
        label: 'CPU LGA Socket',
        description: 'Zero-insertion-force gold-pin socket with retention lever holding the processor.',
        localOffset: [0.0, 0.25, -0.32]
      },
      {
        id: 'dimm-slots',
        label: 'DDR RAM Slots',
        description: 'Four latched vertical memory channels wired directly to the CPU memory controller.',
        localOffset: [0.58, 0.16, -0.25]
      },
      {
        id: 'pcie-slot',
        label: 'PCIe x16 Slot',
        description: 'High-bandwidth reinforced expansion slot for graphics cards and accelerators.',
        localOffset: [-0.08, 0.12, 0.42]
      },
      {
        id: 'cmos-battery',
        label: 'CMOS Battery (CR2032)',
        description: '3V lithium coin cell preserving real-time clock and BIOS settings when powered off.',
        localOffset: [0.45, 0.08, 0.55]
      },
      {
        id: 'rear-io',
        label: 'Rear I/O Port Stack',
        description: 'Integrated USB, RJ45 Ethernet, and audio connectors exiting the back of the case.',
        localOffset: [-0.95, 0.22, -0.45]
      }
    ],
    soloScale: 1.15,
    cameraOffset: [0.65, 0.65, 2.45]
  },
  {
    id: 'cpu',
    name: 'CPU (Central Processing Unit)',
    shortLabel: 'CPU / Processor',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Hardware',
    syllabusCodes: ['1.1', '1.2', '5.1'],
    topicIds: [1, 5],
    summary:
      'The brain of the computer system that executes program instructions using the fetch-decode-execute cycle through its Control Unit (CU), Arithmetic Logic Unit (ALU), and registers.',
    howItWorks: [
      'Control Unit (CU) fetches instructions from RAM, decodes them, and coordinates signals across buses.',
      'Arithmetic Logic Unit (ALU) performs all mathematical calculations (+, -, ×, ÷) and logical comparisons (AND, OR, >, =).',
      'High-speed internal registers (PC, MAR, MDR, ACC) and cache hold active instructions; a heatsink and fan dissipate intense thermal heat.'
    ],
    uses: [
      'Runs the operating system, applications, gaming logic, and calculations in desktops, servers, and smartphones.',
      'Embedded microprocessors control washing machines, microwave ovens, thermostats, and vehicles.'
    ],
    advantages: [
      'Multi-core and gigahertz clock speeds process billions of instructions per second.',
      'Socketed desktop CPUs can be upgraded or cooled with larger heatsinks.'
    ],
    disadvantages: [
      'Generates heavy heat under load, requiring active fan or liquid cooling.',
      'Expensive high-end chips draw significant electrical power.'
    ],
    examTip:
      'Always name the three main internal units of the CPU in exams: Control Unit (CU), Arithmetic Logic Unit (ALU), and Registers.',
    subParts: [
      {
        id: 'ihs',
        label: 'Heat Spreader (IHS)',
        description: 'Nickel-plated copper lid transferring silicon die heat evenly into the cooler.',
        localOffset: [0, 0.12, 0]
      },
      {
        id: 'substrate',
        label: 'Silicon Die & Substrate',
        description: 'Multi-layer PCB housing billions of transistors forming CU, ALU, and cache.',
        localOffset: [0.35, 0.02, 0.25]
      },
      {
        id: 'cooler-fan',
        label: 'Heatpipe Tower & Cooling Fan',
        description: 'Copper heatpipes and aluminum fins cooled by a high-airflow axial fan.',
        localOffset: [0, 0.85, 0]
      }
    ],
    soloScale: 1.5,
    cameraOffset: [2.2, 1.8, 2.5]
  },
  {
    id: 'ram',
    name: 'RAM (Random Access Memory)',
    shortLabel: 'RAM Module',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Hardware',
    syllabusCodes: ['1.1', '1.2'],
    topicIds: [1],
    summary:
      'Volatile primary read/write memory that temporarily stores the currently running operating system, active applications, and open user data for fast CPU access.',
    howItWorks: [
      'Each memory cell stores bits using tiny capacitor-transistor pairs refreshed thousands of times per second (DRAM).',
      'When you open a program or file from the SSD/HDD, it is copied into RAM because RAM responds hundreds of times faster than backing storage.',
      'Because RAM requires continuous power, all stored contents vanish immediately when the computer shuts down or loses power (volatile).'
    ],
    uses: [
      'Holds active OS kernel, browser tabs, spreadsheets, and video frames during editing.',
      'Allows smooth multitasking across several open applications simultaneously.'
    ],
    advantages: [
      'Extremely fast direct read/write speeds compared to HDD or SSD.',
      'Adding more RAM reduces lag and prevents heavy virtual memory paging.'
    ],
    disadvantages: [
      'Volatile: unsaved work in RAM is permanently lost if power fails.',
      'Much higher cost per gigabyte and lower capacity than backing storage.'
    ],
    examTip:
      'Whenever comparing RAM vs ROM, explicitly state that RAM is volatile and read/write (holds current programs/data), whereas ROM is non-volatile and read-only.',
    subParts: [
      {
        id: 'heatsink',
        label: 'Anodized Heatspreader',
        description: 'Finned aluminum casing dissipating heat from high-frequency DDR chips.',
        localOffset: [0, 0.26, 0]
      },
      {
        id: 'dram-ics',
        label: 'DRAM Memory ICs',
        description: 'High-density silicon memory packages storing active working data.',
        localOffset: [-0.45, 0.05, 0.08]
      },
      {
        id: 'gold-pins',
        label: 'Gold Edge Connector & Notch',
        description: '288-pin gold contacts with keying notch preventing backwards insertion.',
        localOffset: [0.35, -0.22, 0]
      }
    ],
    soloScale: 1.6,
    cameraOffset: [2.0, 1.3, 2.3]
  },
  {
    id: 'rom',
    name: 'ROM (Read-Only Memory / BIOS Chip)',
    shortLabel: 'ROM / BIOS',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Hardware',
    syllabusCodes: ['1.1', '1.2'],
    topicIds: [1],
    summary:
      'Non-volatile primary memory permanently storing essential start-up instructions (BIOS/UEFI bootstrap loader) needed to power on and boot the computer.',
    howItWorks: [
      'Retains its firmware data even when mains power and batteries are completely disconnected.',
      'On power-up, the CPU reads the ROM chip first to run POST (Power-On Self-Test), check RAM/keyboard/drives, and locate the OS on backing storage.',
      'In normal computer operation, data in ROM is read-only so users or viruses cannot accidentally erase start-up code.'
    ],
    uses: [
      'Stores BIOS / UEFI start-up firmware on PC motherboards.',
      'Stores fixed control programs in embedded devices (washing machines, microwaves, calculators).'
    ],
    advantages: [
      'Non-volatile: boot instructions are always available immediately at switch-on.',
      'Protected from accidental modification or loss by normal software.'
    ],
    disadvantages: [
      'Cannot be used as general read/write working memory for user files.',
      'Small capacity compared to RAM or SSDs; firmware updates require special flashing tools.'
    ],
    examTip:
      'State exact ROM content for full marks: "Stores start-up / boot-up instructions (BIOS) and is non-volatile (keeps data when power is off)."',
    subParts: [
      {
        id: 'eeprom-ic',
        label: 'BIOS / UEFI Firmware Die',
        description: 'Non-volatile chip holding POST diagnostics and bootstrap loader code.',
        localOffset: [0, 0.14, 0]
      },
      {
        id: 'ic-pins',
        label: 'Gull-Wing Contact Leads',
        description: 'Soldered SPI bus pins linking firmware directly to the motherboard chipset.',
        localOffset: [0.28, 0.02, 0.2]
      },
      {
        id: 'cmos-cell',
        label: 'CMOS Clock & NVRAM',
        description: 'Companion low-power memory preserving system clock and boot order.',
        localOffset: [-0.45, 0.06, -0.15]
      }
    ],
    soloScale: 2.0,
    cameraOffset: [1.8, 1.5, 2.0]
  },
  {
    id: 'gpu',
    name: 'Graphics / Video Card (GPU)',
    shortLabel: 'Graphics Card',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Hardware',
    syllabusCodes: ['1.1', '2.3'],
    topicIds: [1, 2],
    summary:
      'Dedicated expansion card containing a Graphics Processing Unit and fast VRAM that generates and outputs complex 2D/3D images and video frames to monitors.',
    howItWorks: [
      'Receives geometry, textures, and video frames from the CPU over the high-speed PCIe x16 bus.',
      'Thousands of parallel shader cores render pixels, lighting, and shaders simultaneously into high-bandwidth VRAM.',
      'Sends finished digital display signals out through HDMI or DisplayPort connectors while dual fans cool the heatsink.'
    ],
    uses: [
      '3D CAD engineering, video editing, scientific simulation, AI acceleration, and modern 3D gaming.',
      'Driving multiple high-resolution monitors simultaneously.'
    ],
    advantages: [
      'Offloads heavy graphical rendering from the main CPU, boosting frame rates dramatically.',
      'Dedicated VRAM avoids sharing slower system RAM.'
    ],
    disadvantages: [
      'High cost, large physical footprint, and substantial power draw (often needs extra PSU cables).',
      'Generates heat and fan noise under intensive workloads.'
    ],
    examTip:
      'Mention "video card / graphics card" when listing internal hardware devices needed to process high-end 3D graphics or CAD visuals.',
    subParts: [
      {
        id: 'dual-fans',
        label: 'Dual Axial Cooling Fans',
        description: 'High-static-pressure fans pushing air across the aluminum fin stack.',
        localOffset: [-0.25, 0.15, 0.35]
      },
      {
        id: 'heatsink-pipes',
        label: 'Copper Heatpipes & Fin Array',
        description: 'Draws thermal energy away from the GPU die and GDDR VRAM chips.',
        localOffset: [0.45, 0.16, 0.0]
      },
      {
        id: 'pcie-fingers',
        label: 'PCIe x16 Gold Connector',
        description: 'High-speed motherboard slot interface carrying rendering commands.',
        localOffset: [-0.15, -0.24, -0.18]
      },
      {
        id: 'display-ports',
        label: 'HDMI & DisplayPort Bracket',
        description: 'Digital video outputs connecting external monitors and projectors.',
        localOffset: [-0.95, 0.08, 0.0]
      }
    ],
    soloScale: 1.2,
    cameraOffset: [2.4, 1.5, 2.5]
  },
  {
    id: 'sound_card',
    name: 'Sound Card (Audio Interface)',
    shortLabel: 'Sound Card',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Hardware',
    syllabusCodes: ['1.1', '2.3'],
    topicIds: [1, 2],
    summary:
      'Internal expansion circuit board that converts digital audio data into analogue electrical waves for speakers/headphones (DAC) and records analogue microphone input into digital audio (ADC).',
    howItWorks: [
      'A Digital-to-Analogue Converter (DAC) turns binary audio samples from software into smooth analogue waveforms sent to speakers.',
      'An Analogue-to-Digital Converter (ADC) samples microphone voltage thousands of times per second into digital PCM data.',
      'Hardware DSP filtering and EMI shielding reduce electrical motherboard noise for studio-clear sound.'
    ],
    uses: [
      'Playing music, game soundscapes, voice conferencing, and music/podcast production.',
      'Connecting studio microphones, surround speakers, and headphones.'
    ],
    advantages: [
      'Delivers cleaner signal-to-noise ratio and higher amplification than basic onboard audio.',
      'Supports multi-channel surround sound and low-latency recording.'
    ],
    disadvantages: [
      'Occupies an internal PCIe slot and adds cost when onboard motherboard audio suffices for basic tasks.'
    ],
    examTip:
      'Remember both conversion directions: DAC (digital file -> analogue speaker signal) and ADC (analogue mic sound -> digital file).',
    subParts: [
      {
        id: 'emi-shield',
        label: 'EMI-Shielded Audio DSP',
        description: 'Isolated audio processor protected from electromagnetic interference.',
        localOffset: [0.05, 0.12, 0.05]
      },
      {
        id: 'audio-caps',
        label: 'Gold Audio Capacitors',
        description: 'Precision filtering components smoothing power for clean sound output.',
        localOffset: [0.42, 0.14, 0.12]
      },
      {
        id: 'trs-jacks',
        label: '3.5mm Audio & Mic Jacks',
        description: 'Colour-coded analogue ports for headphones, speakers, and microphones.',
        localOffset: [-0.62, 0.1, 0.0]
      }
    ],
    soloScale: 1.6,
    cameraOffset: [1.9, 1.3, 2.0]
  },
  {
    id: 'nic',
    name: 'Network Interface Card (NIC)',
    shortLabel: 'NIC Card',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Hardware',
    syllabusCodes: ['1.1', '4.1'],
    topicIds: [1, 4],
    summary:
      'Internal hardware adapter that connects a computer to a wired (Ethernet) or wireless (Wi-Fi) network and gives the device a unique factory-assigned MAC address.',
    howItWorks: [
      'Packages outgoing data into network frames stamped with the card’s unique 48-bit hexadecimal MAC address.',
      'Converts digital binary frames into electrical pulses (Ethernet cable) or radio waves (Wi-Fi antenna).',
      'Listens for incoming frames addressed to its MAC address and passes valid packets to the OS network stack.'
    ],
    uses: [
      'Connecting desktops, laptops, servers, and smart devices to a LAN or router.',
      'Identifying specific hardware devices on switches and MAC filtering tables.'
    ],
    advantages: [
      'Wired Ethernet NICs deliver stable, low-latency, high-bandwidth gigabit connections less prone to interference.',
      'Hardware MAC addressing enables switches to send frames accurately.'
    ],
    disadvantages: [
      'Wired NICs require physical Cat6/Ethernet cabling to a wall socket or switch.',
      'Wireless NICs are vulnerable to wall attenuation and radio interference.'
    ],
    examTip:
      'Link NIC directly to MAC addresses: switches inspect the NIC’s unique MAC address to forward frames only to the target port.',
    subParts: [
      {
        id: 'rj45-port',
        label: 'RJ45 Ethernet Port',
        description: 'Shielded 8-pin twisted-pair port with amber/green link & speed LEDs.',
        localOffset: [-0.58, 0.1, 0]
      },
      {
        id: 'nic-chip',
        label: 'Ethernet Controller IC',
        description: 'Hardware packet processor handling MAC framing and checksums.',
        localOffset: [0.12, 0.1, 0.05]
      },
      {
        id: 'mac-label',
        label: 'Unique MAC Address Tag',
        description: 'Permanent 48-bit hexadecimal hardware identifier burned at factory.',
        localOffset: [0.42, 0.08, -0.12]
      }
    ],
    soloScale: 1.6,
    cameraOffset: [1.9, 1.3, 2.0]
  },
  {
    id: 'hdd',
    name: 'Internal Hard Disk Drive (HDD)',
    shortLabel: 'HDD (Magnetic)',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Storage',
    syllabusCodes: ['1.1', '3.1'],
    topicIds: [1, 3],
    summary:
      'Magnetic backing storage device using rapidly spinning magnetised platters and moving read/write heads for high-capacity, low-cost non-volatile data storage.',
    howItWorks: [
      'A central spindle motor spins polished metal platters coated in magnetic material at 5,400–7,200 RPM.',
      'An electromagnetic actuator arm swings tiny read/write heads across concentric tracks and sectors to flip magnetic domains (0s and 1s).',
      'Supports direct (random) access to jump directly to any sector without reading the whole platter.'
    ],
    uses: [
      'Desktop PC bulk media storage, CCTV recording servers, NAS arrays, and cloud data centres.',
      'Storing large video libraries, backups, and archives cheaply.'
    ],
    advantages: [
      'Very low cost per gigabyte/terabyte and massive capacities (multi-terabyte).',
      'Long service life for sequential archival writes compared to early flash cells.'
    ],
    disadvantages: [
      'Moving mechanical parts make HDDs slower, noisier, heavier, and easily damaged by physical knocks or drops.',
      'Higher power consumption and heat than solid-state drives.'
    ],
    examTip:
      'Contrast HDD vs SSD cleanly: HDD uses spinning magnetic platters + moving arms (cheaper/GB, fragile); SSD uses flash chips + no moving parts (faster, silent, rugged).',
    subParts: [
      {
        id: 'platters',
        label: 'Magnetic Platters',
        description: 'Mirror-smooth concentric disks holding magnetised binary tracks and sectors.',
        localOffset: [-0.08, 0.16, -0.12]
      },
      {
        id: 'actuator-arm',
        label: 'Actuator Arm & R/W Head',
        description: 'Voice-coil driven arm sweeping read/write heads microns above the platter.',
        localOffset: [0.35, 0.18, 0.36]
      },
      {
        id: 'spindle',
        label: 'Spindle Hub Motor',
        description: 'Precision brushless motor spinning platters smoothly at thousands of RPM.',
        localOffset: [-0.08, 0.18, -0.12]
      },
      {
        id: 'sata-pcb',
        label: 'SATA Interface & PCB',
        description: 'Underside controller board and SATA data/power connectors.',
        localOffset: [0.0, -0.12, 0.62]
      }
    ],
    soloScale: 1.45,
    cameraOffset: [2.0, 1.8, 2.2]
  },
  {
    id: 'ssd',
    name: 'Solid-State Drive (NVMe M.2 & SATA SSD)',
    shortLabel: 'SSD (Flash)',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Storage',
    syllabusCodes: ['1.1', '3.3'],
    topicIds: [1, 3],
    summary:
      'High-speed non-volatile solid-state backing storage using NAND flash memory chips and floating-gate transistors with zero moving mechanical parts.',
    howItWorks: [
      'Stores binary charges inside microscopic floating-gate or charge-trap NAND flash transistors — retaining data with no power.',
      'A dedicated flash controller chip distributes reads/writes across multiple NAND dies simultaneously (wear levelling).',
      'Connects either directly into a motherboard M.2 NVMe PCIe slot or via a 2.5" SATA cable.'
    ],
    uses: [
      'Primary OS and application boot drives in modern laptops, ultrabooks, desktops, and tablets.',
      'High-speed video editing scratch disks and enterprise database servers.'
    ],
    advantages: [
      'Dramatically faster boot and file-access times than HDDs with near-instant seek latency.',
      'Zero moving parts: silent, lighter, cooler, low battery draw, and highly shock-resistant.'
    ],
    disadvantages: [
      'Higher cost per gigabyte than equivalent capacity magnetic HDDs.',
      'Flash memory cells have a finite number of program/erase write cycles over extreme lifetimes.'
    ],
    examTip:
      'State "uses NAND flash memory with no moving parts" whenever explaining why SSDs outperform HDDs in speed, silence, battery life, and drop resistance.',
    subParts: [
      {
        id: 'nand-chips',
        label: 'NAND Flash Packages',
        description: 'Non-volatile silicon chips storing gigabytes/terabytes of binary data.',
        localOffset: [0.0, 0.08, 0.18]
      },
      {
        id: 'controller-ic',
        label: 'NVMe Flash Controller',
        description: 'Manages error correction, encryption, and wear levelling across cells.',
        localOffset: [-0.24, 0.08, -0.05]
      },
      {
        id: 'm2-pins',
        label: 'M.2 Gold Keyed Pins',
        description: 'Direct PCIe lane pins delivering multi-gigabyte-per-second throughput.',
        localOffset: [-0.45, 0.05, -0.18]
      }
    ],
    soloScale: 1.65,
    cameraOffset: [1.9, 1.5, 2.0]
  },
  {
    id: 'psu',
    name: 'Power Supply Unit (PSU)',
    shortLabel: 'Power Supply (PSU)',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Hardware',
    syllabusCodes: ['1.1', '8.1'],
    topicIds: [1, 8],
    summary:
      'Internal electrical unit that converts high-voltage alternating current (AC) mains power into regulated, low-voltage direct current (DC: +12V, +5V, +3.3V) for computer components.',
    howItWorks: [
      'Mains AC enters via the rear IEC power socket, passes through surge filtering, and is rectified and switched at high frequency.',
      'Step-down transformers isolate and convert power into stable +12V (CPU, GPU, motors), +5V, and +3.3V rails (logic/USB/SSD).',
      'An integrated cooling fan exhausts heat through a honeycomb grill, while over-current and short-circuit protection shut off faulty rails safely.'
    ],
    uses: [
      'Powers the motherboard, CPU, graphics card, storage drives, and case fans inside desktop PCs and servers.'
    ],
    advantages: [
      'Provides clean voltage regulation and built-in surge/short-circuit protection.',
      'Modular cables keep airflow neat inside the chassis.'
    ],
    disadvantages: [
      'Opening a PSU casing is an extreme electrocution hazard due to high-voltage capacitors even after unplugging.',
      'Undersized wattage causes instability or unexpected shutdowns under peak load.'
    ],
    examTip:
      'Relate PSU safety to Topic 8.1: never overload wall sockets feeding PCs, keep liquids away, and never open a sealed PSU.',
    subParts: [
      {
        id: 'psu-fan',
        label: 'Intake Cooling Fan',
        description: 'Draws cool air over internal transformers and rectifiers.',
        localOffset: [0, 0.36, 0]
      },
      {
        id: 'ac-switch',
        label: 'AC Mains Inlet & Breaker',
        description: 'Rear IEC C14 mains socket and master isolation switch.',
        localOffset: [-0.55, 0.05, 0.25]
      },
      {
        id: 'atx-loom',
        label: '24-Pin ATX & PCIe Loom',
        description: 'Regulated +12V/+5V/+3.3V DC harnesses feeding motherboard and drives.',
        localOffset: [0.58, 0.02, -0.15]
      }
    ],
    soloScale: 1.4,
    cameraOffset: [2.1, 1.5, 2.3]
  },
  {
    id: 'optical_drive',
    name: 'Internal Optical Drive (CD/DVD/Blu-ray)',
    shortLabel: 'Optical Drive',
    group: 'internal',
    category: 'internal',
    categoryLabel: 'Internal Storage',
    syllabusCodes: ['1.1', '3.2'],
    topicIds: [1, 3],
    summary:
      'Internal drive unit that uses a precision laser beam and photo-sensor to read and write microscopic pits and lands on spinning CD, DVD, or Blu-ray discs.',
    howItWorks: [
      'A motorised tray draws the optical disc inside and clamps it onto a variable-speed spindle motor.',
      'A laser diode shines onto the reflective spiral track; differences in reflected light between flat lands and etched pits decode into 0s and 1s.',
      'Blu-ray uses a short 405nm blue-violet laser allowing much tighter tracks (25–50 GB) than DVD (650nm red, 4.7 GB) or CD (780nm IR, 700 MB).'
    ],
    uses: [
      'Installing legacy software, playing physical movies/music, reading medical scans, and creating physical backups.'
    ],
    advantages: [
      'Reads cheap, portable, immune-to-magnetic-field optical discs.',
      'ROM discs cannot be accidentally overwritten.'
    ],
    disadvantages: [
      'Much slower transfer speeds than SSDs/HDDs and bulky for thin modern laptops.',
      'Moving laser carriage and open trays can suffer mechanical dust/wear issues.'
    ],
    examTip:
      'Always connect laser wavelength to capacity: shorter blue-violet wavelength (Blu-ray) reads narrower pits -> much higher storage capacity.',
    subParts: [
      {
        id: 'disc-tray',
        label: 'Motorised Loading Tray',
        description: 'Slides open to accept 12cm optical discs cleanly.',
        localOffset: [0, 0.06, 0.55]
      },
      {
        id: 'laser-pickup',
        label: 'Laser Diode Pickup Lens',
        description: 'Moves radially along guide rails to focus red/blue-violet beam onto pits.',
        localOffset: [0.0, 0.08, 0.25]
      },
      {
        id: 'spindle-hub',
        label: 'Disc Clamping Spindle',
        description: 'Centres and spins the optical disc smoothly inside the bay.',
        localOffset: [0.0, 0.09, 0.58]
      }
    ],
    soloScale: 1.45,
    cameraOffset: [2.0, 1.5, 2.4]
  },

  // =========================================================================
  // EXTERNAL HARDWARE: INPUT DEVICES & SENSORS (6 ITEMS)
  // =========================================================================
  {
    id: 'keyboard',
    name: 'Keyboard (QWERTY / Ergonomic / Concept)',
    shortLabel: 'Keyboard',
    group: 'external',
    category: 'input',
    categoryLabel: 'External · Input Device',
    syllabusCodes: ['1.1', '2.1', '5.2'],
    topicIds: [1, 2, 5],
    summary:
      'Primary manual text-entry input device using a matrix of mechanical or membrane switches to transmit character keycodes (ASCII/Unicode) to the computer.',
    howItWorks: [
      'Pressing a key closes an electrical switch beneath the keycap, identifying its row and column in an internal keyboard matrix.',
      'An embedded microcontroller converts the key coordinates into a scan code sent via USB or Bluetooth to the OS.',
      'Variants include Ergonomic split keyboards (preventing RSI wrist strain), Concept keyboards (programmable icon overlays for fast-food tills), and Numeric keypads.'
    ],
    uses: [
      'Typing essays, coding, spreadsheet formulas, and fast data entry.',
      'Concept keyboards speed up restaurant POS orders; numeric keypads simplify ATM PIN and accounting entry.'
    ],
    advantages: [
      'Fast, accurate entry of alphanumeric text and keyboard shortcuts.',
      'Ergonomic models and wrist rests reduce Repetitive Strain Injury (RSI).'
    ],
    disadvantages: [
      'Slower than Direct Data Entry (DDE) like barcode/OCR and prone to human typing mistakes.',
      'Prolonged improper typing causes RSI in wrists and fingers.'
    ],
    examTip:
      'Match keyboard subtype to scenario: Concept keyboard -> fast-food/hospital icon buttons; Ergonomic keyboard -> preventing RSI; Numeric keypad -> ATMs/till.',
    subParts: [
      {
        id: 'qwerty-bank',
        label: 'Alphanumeric Key Matrix',
        description: 'Tactile keycaps triggering row-column switch signals per keystroke.',
        localOffset: [-0.25, 0.14, 0.0]
      },
      {
        id: 'numpad',
        label: 'Numeric Keypad',
        description: 'Dedicated calculator-style number grid for rapid financial/PIN entry.',
        localOffset: [0.68, 0.14, 0.02]
      },
      {
        id: 'wrist-rest',
        label: 'Ergonomic Wrist Rest',
        description: 'Cushioned angled support keeping wrists neutral to help prevent RSI.',
        localOffset: [0.0, 0.05, 0.42]
      }
    ],
    soloScale: 1.5,
    cameraOffset: [0.5, 1.8, 2.2]
  },
  {
    id: 'mouse_trackerball',
    name: 'Optical Mouse & Trackerball',
    shortLabel: 'Mouse & Trackerball',
    group: 'external',
    category: 'input',
    categoryLabel: 'External · Pointing Input',
    syllabusCodes: ['1.1', '2.1', '5.2'],
    topicIds: [1, 2, 5],
    summary:
      'WIMP graphical pointing devices translating physical hand or finger movement into cursor coordinates and button-click events on screen.',
    howItWorks: [
      'An optical mouse shines an LED/laser onto the desk surface and takes thousands of micro-photos per second to calculate X/Y movement.',
      'A trackerball keeps a stationary base while the user rolls an exposed sphere with fingers/thumb — ideal where desk space is tight or for limited hand mobility.',
      'Microswitches under left/right buttons and an optical rotary encoder on the scroll wheel register clicks and scrolling.'
    ],
    uses: [
      'Navigating GUIs (WIMP), CAD drawing, photo editing, and gaming.',
      'Trackerballs are common in air-traffic control consoles, kiosks, and accessibility setups.'
    ],
    advantages: [
      'Faster and more intuitive than typing cursor commands in a GUI.',
      'Trackerballs need almost zero desk surface and reduce arm movement/RSI.'
    ],
    disadvantages: [
      'Optical mice struggle on glossy/transparent glass surfaces and need clear desk space.',
      'Trackerball rollers require occasional cleaning from dust.'
    ],
    examTip:
      'Why pick a trackerball over a mouse? Limited desk space (e.g., inside a cockpit/control console) or users with RSI/motor impairments.',
    subParts: [
      {
        id: 'optical-mouse',
        label: 'Optical Mouse & Scroll Wheel',
        description: 'LED optical sensor tracks desk movement; tactile scroll wheel navigates pages.',
        localOffset: [-0.36, 0.12, 0.0]
      },
      {
        id: 'trackerball-unit',
        label: 'Ergonomic Trackerball Sphere',
        description: 'Stationary base housing a free-rolling ball for cramped spaces or accessibility.',
        localOffset: [0.42, 0.18, 0.0]
      }
    ],
    soloScale: 1.8,
    cameraOffset: [1.6, 1.5, 2.0]
  },
  {
    id: 'scanner',
    name: 'Flatbed Scanner',
    shortLabel: 'Flatbed Scanner',
    group: 'external',
    category: 'input',
    categoryLabel: 'External · Imaging Input',
    syllabusCodes: ['2.1', '2.2'],
    topicIds: [2],
    summary:
      'Optical input device that illuminates physical paper documents or photographs and converts reflected light into high-resolution digital bitmap images.',
    howItWorks: [
      'A document is placed face-down on the glass platen and covered by the lid to block ambient stray light.',
      'A bright LED light bar and Charge-Coupled Device (CCD) or CIS sensor carriage sweep smoothly along precision rails beneath the glass.',
      'Reflected RGB light intensity is converted by an ADC into pixels; OCR software can then extract editable text from the scan.'
    ],
    uses: [
      'Digitising old family photos, signed legal contracts, artwork, and books for archival or email.',
      'Capturing printed pages prior to Optical Character Recognition (OCR).'
    ],
    advantages: [
      'Produces crisp, distortion-free high-DPI reproductions compared to hand-held phone photos.',
      'Preserves fragile originals digitally and integrates seamlessly with OCR.'
    ],
    disadvantages: [
      'Bulky desk footprint and slow when scanning multi-page documents without an auto-feeder.',
      'High-DPI scans generate huge uncompressed file sizes.'
    ],
    examTip:
      'Distinguish hardware from software: a scanner captures an image; OCR software converts that scanned image into editable word-processor text.',
    subParts: [
      {
        id: 'glass-platen',
        label: 'Glass Platen Bed',
        description: 'Flat optical glass supporting physical pages and photographs.',
        localOffset: [0, 0.14, 0]
      },
      {
        id: 'ccd-bar',
        label: 'CCD Light & Scan Carriage',
        description: 'Moving illuminated sensor strip capturing reflected pixels line by line.',
        localOffset: [-0.12, 0.12, 0.08]
      },
      {
        id: 'hinged-lid',
        label: 'Hinged Document Lid',
        description: 'Presses curled pages flat and blocks external room glare.',
        localOffset: [0, 0.45, -0.35]
      }
    ],
    soloScale: 1.45,
    cameraOffset: [2.1, 1.7, 2.3]
  },
  {
    id: 'webcam_mic',
    name: 'Webcam & Microphone',
    shortLabel: 'Webcam & Mic',
    group: 'external',
    category: 'input',
    categoryLabel: 'External · Audio/Video Input',
    syllabusCodes: ['2.1', '4.3'],
    topicIds: [2, 4],
    summary:
      'Combined live video camera and sound transducer capturing real-time video streams and voice audio for conferencing, authentication, and recording.',
    howItWorks: [
      'Multi-element glass lenses focus live light onto a CMOS sensor inside the webcam to stream compressed video frames via USB.',
      'Inside the microphone grille, sound waves vibrate a diaphragm/coil or MEMS capacitor, inducing an analogue voltage converted to digital audio by an ADC.',
      'Often paired with speakers/headsets for two-way electronic video conferencing.'
    ],
    uses: [
      'Online lessons, video conferencing (Topic 4.3), facial recognition login, and voice-recognition interfaces (Topic 1.3).'
    ],
    advantages: [
      'Enables face-to-face remote collaboration saving travel time and carbon emissions.',
      'Supports hands-free voice dictation and dialogue-based OS commands.'
    ],
    disadvantages: [
      'Depends on strong broadband bandwidth; poor lighting or background noise degrades clarity.',
      'Privacy risk if left uncovered or compromised by spyware/RAT malware.'
    ],
    examTip:
      'Topic 4.3 exam favourite: always list webcam + microphone + speakers/headset + broadband internet as core video-conferencing hardware.',
    subParts: [
      {
        id: 'optical-lens',
        label: 'Glass Lens & CMOS Sensor',
        description: 'Captures live video frames with auto-exposure and privacy shutter.',
        localOffset: [0, 0.25, 0.18]
      },
      {
        id: 'stereo-mics',
        label: 'Dual Noise-Cancelling Mics',
        description: 'Converts vocal acoustic waves into electrical signals for ADC sampling.',
        localOffset: [-0.32, 0.25, 0.12]
      },
      {
        id: 'monitor-mount',
        label: 'Articulated Desk/Monitor Clip',
        description: 'Adjustable clamp positioning camera at eye level for ergonomic posture.',
        localOffset: [0, 0.04, -0.1]
      }
    ],
    soloScale: 1.8,
    cameraOffset: [1.6, 1.4, 2.0]
  },
  {
    id: 'touchscreen',
    name: 'Touchscreen Tablet (Input + Output)',
    shortLabel: 'Touchscreen',
    group: 'external',
    category: 'input',
    categoryLabel: 'Dual Input / Output',
    syllabusCodes: ['1.4', '2.1', '2.3'],
    topicIds: [1, 2],
    summary:
      'Dual-purpose hardware device combining a visual LCD/OLED output screen with a touch-sensitive glass input layer for direct finger or stylus interaction.',
    howItWorks: [
      'Capacitive touchscreens coat glass with a transparent conductive grid; touching it changes the local electrostatic field, pinpointing multi-touch X/Y coordinates.',
      'Resistive touchscreens press two flexible conductive layers together — cheaper and usable with gloves or any stylus.',
      'Gesture software interprets taps, pinches, and swipes while displaying instant visual output underneath.'
    ],
    uses: [
      'Smartphones, tablets, museum info kiosks, restaurant ordering terminals, and airport check-in screens.'
    ],
    advantages: [
      'Saves physical space by removing separate mouse and keyboard hardware.',
      'Intuitive for novices and public kiosks; easy to wipe clean in medical/food environments.'
    ],
    disadvantages: [
      'Heavy typing on glass virtual keyboards is slower and less ergonomic than physical keyboards.',
      'Screen smudges easily and can fail if glass cracks; limited precision for fine CAD work.'
    ],
    examTip:
      'Touchscreen is the classic IGCSE example of a device that acts as BOTH an input device and an output device simultaneously.',
    subParts: [
      {
        id: 'touch-glass',
        label: 'Capacitive Touch Layer',
        description: 'Detects electrostatic finger coordinates and multi-touch gestures.',
        localOffset: [0, 0.22, 0.12]
      },
      {
        id: 'display-panel',
        label: 'IPS Output Display',
        description: 'Renders crisp UI controls, virtual keyboard, and interactive visuals.',
        localOffset: [0, 0.08, 0.0]
      }
    ],
    soloScale: 1.5,
    cameraOffset: [1.6, 1.6, 2.2]
  },
  {
    id: 'sensors_adc',
    name: 'Analogue Sensors & ADC Module',
    shortLabel: 'Sensors & ADC',
    group: 'external',
    category: 'input',
    categoryLabel: 'External · Monitoring & Control',
    syllabusCodes: ['2.1', '6.2'],
    topicIds: [2, 6],
    summary:
      'Input transducers that continuously measure physical environmental quantities (temperature, light, pH, moisture, pressure) and convert analogue voltages into digital data via an ADC.',
    howItWorks: [
      'Sensors output a continuously varying analogue electrical signal (voltage/resistance) proportional to temperature, brightness, or humidity.',
      'Because computers only understand discrete binary numbers, an Analogue-to-Digital Converter (ADC) samples the signal into digital values.',
      'A microprocessor compares readings against preset threshold limits and triggers actuators (heaters, alarms, motors) in a feedback loop.'
    ],
    uses: [
      'Computerised greenhouses, central heating thermostats, hospital ICU monitors, automatic street lights, and weather stations.'
    ],
    advantages: [
      'Monitors hazardous or remote environments 24/7 with higher accuracy and consistency than humans.',
      'Triggers instant automated control responses without fatigue.'
    ],
    disadvantages: [
      'Sensors can drift out of calibration or corrode in harsh chemicals and require an ADC to interface with computers.'
    ],
    examTip:
      'Always explain why an ADC is required: sensors output analogue signals, whereas computers/microprocessors can only process digital binary data.',
    subParts: [
      {
        id: 'temp-probe',
        label: 'Temperature Thermistor Probe',
        description: 'Stainless probe measuring continuous thermal changes in air or liquid.',
        localOffset: [-0.45, 0.22, 0.25]
      },
      {
        id: 'ldr-dome',
        label: 'Light (LDR) & Humidity Dome',
        description: 'Photo-resistive and capacitive domes sampling ambient brightness and moisture.',
        localOffset: [0.42, 0.26, 0.15]
      },
      {
        id: 'adc-board',
        label: 'ADC Converter & Readout',
        description: 'Converts continuous analogue sensor voltages into discrete binary values.',
        localOffset: [0, 0.18, -0.1]
      }
    ],
    soloScale: 1.6,
    cameraOffset: [1.9, 1.6, 2.2]
  },

  // =========================================================================
  // EXTERNAL HARDWARE: DIRECT DATA ENTRY (DDE) (4 ITEMS)
  // =========================================================================
  {
    id: 'barcode_qr_reader',
    name: 'Barcode & QR Code Scanner',
    shortLabel: 'Barcode / QR Reader',
    group: 'external',
    category: 'dde',
    categoryLabel: 'Direct Data Entry (DDE)',
    syllabusCodes: ['2.2', '6.3'],
    topicIds: [2, 6],
    summary:
      'Direct data entry optical reader that scans dark/light bar patterns or 2D QR matrices to look up product records, prices, or web links automatically.',
    howItWorks: [
      'Shines a red laser or LED across parallel black-and-white barcode stripes; black bars absorb light while white spaces reflect it onto a photodiode.',
      'Converts reflected pulse widths into a binary product number (GTIN/EAN) verified by a check digit.',
      'Sends the code to the POS computer to look up price/description in the stock database and deduct 1 from stock count.'
    ],
    uses: [
      'Supermarket POS checkouts, warehouse stock control, library book loans, boarding passes, and QR mobile ticketing.'
    ],
    advantages: [
      'Much faster and far more accurate than typing 13-digit product numbers manually.',
      'Enables real-time stock tracking and automatic re-ordering.'
    ],
    disadvantages: [
      'Requires clear line-of-sight; torn, smudged, or crumpled labels fail to scan.',
      '1D barcodes hold limited digits (only a lookup ID, not full product descriptions).'
    ],
    examTip:
      'Crucial exam fact: barcodes do NOT store the item price inside the stripes — they store a product ID code used to look up the price in the store database!',
    subParts: [
      {
        id: 'scan-window',
        label: 'Laser / Optical Scan Window',
        description: 'Emits red laser sweep and captures reflected dark/light pattern.',
        localOffset: [0, 0.56, 0.36]
      },
      {
        id: 'qr-product',
        label: 'Barcode & QR Sample Target',
        description: '1D linear product stripes plus high-capacity 2D QR matrix.',
        localOffset: [0.35, 0.08, 0.42]
      }
    ],
    soloScale: 1.7,
    cameraOffset: [2.0, 1.5, 2.2]
  },
  {
    id: 'rfid_reader',
    name: 'RFID Reader & Contactless Tag',
    shortLabel: 'RFID Reader',
    group: 'external',
    category: 'dde',
    categoryLabel: 'Direct Data Entry (DDE)',
    syllabusCodes: ['2.2', '6.4'],
    topicIds: [2, 6],
    summary:
      'Radio Frequency Identification reader that wirelessly powers and reads microchips embedded inside tags, passports, or smartcards without requiring physical contact or line-of-sight.',
    howItWorks: [
      'The reader’s copper antenna coil emits a continuous radio-frequency electromagnetic field.',
      'When a passive RFID tag enters range, its internal spiral antenna harvests energy from the radio wave and transmits its stored ID back.',
      'Active tags contain a small battery to broadcast over much longer distances (e.g., toll highways or shipping containers).'
    ],
    uses: [
      'Contactless bank cards, biometric e-passports, warehouse pallet tracking, livestock ear tags, and library security gates.'
    ],
    advantages: [
      'No line-of-sight needed: can read tags hidden inside boxes, wallets, or clothing.',
      'Can read dozens of tagged items simultaneously at high speed.'
    ],
    disadvantages: [
      'More expensive per tag than printed paper barcodes.',
      'Radio signals can suffer collision/shielding near metal or liquid, and raise wireless skimming concerns.'
    ],
    examTip:
      'Compare RFID vs Barcode: RFID needs NO line-of-sight, works through packaging, and can read many tags simultaneously.',
    subParts: [
      {
        id: 'rf-pad',
        label: 'RF Induction Reader Pad',
        description: 'Transceiver coil generating radio field to energise nearby tags.',
        localOffset: [-0.15, 0.14, 0]
      },
      {
        id: 'rfid-tag',
        label: 'RFID Smartcard & Copper Coil',
        description: 'Passive microchip bonded to internal antenna coil responding with ID data.',
        localOffset: [0.32, 0.22, 0.12]
      }
    ],
    soloScale: 1.7,
    cameraOffset: [1.8, 1.6, 2.0]
  },
  {
    id: 'chip_pin_magstripe',
    name: 'Chip & PIN + Magnetic Stripe Reader',
    shortLabel: 'Chip & PIN / Stripe',
    group: 'external',
    category: 'dde',
    categoryLabel: 'Direct Data Entry (DDE)',
    syllabusCodes: ['2.2', '6.2'],
    topicIds: [2, 6],
    summary:
      'Secure payment DDE terminal reading encrypted EMV smartcard microchips (verified by a 4-digit PIN) alongside a legacy magnetic stripe swipe track.',
    howItWorks: [
      'Inserting the bank card aligns gold contact pads with the terminal to power the embedded EMV crypto-microchip.',
      'The user enters a secret 4-digit PIN on the shielded keypad; the chip verifies the PIN locally without transmitting it in plaintext.',
      'The side magnetic swipe slot reads iron-oxide stripes on hotel keycards or legacy cards via electromagnetic induction.'
    ],
    uses: [
      'Retail EFTPOS checkouts, ATMs, hotel room keycard encoders, and library membership terminals.'
    ],
    advantages: [
      'Chip & PIN offers strong cryptographic security against card cloning compared to plain magnetic stripes.',
      'Fast automated debit/credit authorisation directly with the bank.'
    ],
    disadvantages: [
      'Magnetic stripes hold tiny capacity and easily wipe/demagnetise near magnets or phones.',
      'Shoulder-surfing can observe a typed PIN if privacy shields are ignored.'
    ],
    examTip:
      'Know both drawbacks of magnetic stripe readers: tiny storage capacity and easily damaged/erased by stray magnetic fields.',
    subParts: [
      {
        id: 'emv-slot',
        label: 'EMV Smartcard Chip Slot',
        description: 'Reads encrypted cryptographic chip embedded on bank cards.',
        localOffset: [0, 0.08, 0.42]
      },
      {
        id: 'mag-track',
        label: 'Magnetic Stripe Swipe Slot',
        description: 'Induction head reading low-capacity magnetised data track.',
        localOffset: [0.38, 0.2, 0]
      },
      {
        id: 'pin-pad',
        label: 'Shielded PIN Keypad & Screen',
        description: 'Tamper-resistant numeric pad verifying the cardholder’s 4-digit PIN.',
        localOffset: [0, 0.24, 0.05]
      }
    ],
    soloScale: 1.75,
    cameraOffset: [1.8, 1.7, 2.2]
  },
  {
    id: 'omr_ocr_reader',
    name: 'OMR & OCR Optical Sheet Reader',
    shortLabel: 'OMR / OCR Reader',
    group: 'external',
    category: 'dde',
    categoryLabel: 'Direct Data Entry (DDE)',
    syllabusCodes: ['2.2'],
    topicIds: [2],
    summary:
      'High-speed sheet-fed direct data entry scanner used for Optical Mark Recognition (reading shaded exam/lottery bubbles) and Optical Character Recognition (digitising printed text).',
    howItWorks: [
      'Feed rollers pull standardized paper forms past bright LED/infrared sensors at hundreds of sheets per minute.',
      'In OMR mode, sensors measure reflected light at fixed X/Y coordinates to detect pencil or pen marks inside answer lozenges.',
      'In OCR mode, captured letter shapes are matched against character templates to output editable text (used in ANPR plates and passport readers).'
    ],
    uses: [
      'Marking multiple-choice exam papers, lottery slips, school attendance registers (OMR), and reading passports/number plates (OCR).'
    ],
    advantages: [
      'Ultra-fast batch processing with near-zero human transcription error.',
      'Eliminates manual data-entry staff costs for large surveys or exams.'
    ],
    disadvantages: [
      'OMR forms must be printed on exact paper templates and folded/torn sheets jam easily.',
      'OCR struggles with messy handwriting or unusual fonts.'
    ],
    examTip:
      'Never confuse OMR (detects the POSITION of shaded marks on MCQ forms) with OCR (recognises CHARACTER SHAPES into editable text).',
    subParts: [
      {
        id: 'sheet-feeder',
        label: 'Automatic Sheet Feeder',
        description: 'Pulls stacked MCQ forms or printed pages rapidly through the sensor bay.',
        localOffset: [0, 0.42, -0.18]
      },
      {
        id: 'omr-form',
        label: 'OMR Shaded Bubble Sheet',
        description: 'Pre-printed grid where light reflection detects dark marks at fixed positions.',
        localOffset: [0, 0.22, 0.42]
      }
    ],
    soloScale: 1.55,
    cameraOffset: [2.0, 1.7, 2.2]
  },

  // =========================================================================
  // EXTERNAL HARDWARE: OUTPUT & CONTROL DEVICES (6 ITEMS)
  // =========================================================================
  {
    id: 'monitor',
    name: 'LCD / LED Monitor',
    shortLabel: 'LCD/LED Monitor',
    group: 'external',
    category: 'output',
    categoryLabel: 'External · Visual Output',
    syllabusCodes: ['1.1', '2.3', '5.2'],
    topicIds: [1, 2, 5],
    summary:
      'Primary soft-copy visual output device using millions of addressable liquid-crystal pixels backlit by energy-efficient LEDs to display graphics, text, and video.',
    howItWorks: [
      'Digital display signals arrive via HDMI or DisplayPort from the GPU.',
      'An LED backlight shines through liquid-crystal shutters and RGB sub-pixel colour filters modulated per frame (60–144+ times per second).',
      'Matte anti-glare coatings and height-adjustable ergonomic stands reduce eye strain and neckache (Topic 5.2).'
    ],
    uses: [
      'General desktop computing, CAD design, medical imaging, video editing, and classroom workstations.'
    ],
    advantages: [
      'Slim, lightweight, low power draw, crisp resolution, and zero flicker compared to legacy CRTs.',
      'No paper waste for soft-copy previews.'
    ],
    disadvantages: [
      'Extended viewing at improper height or glare causes eye strain, headaches, and neck pain.',
      'Output disappears when powered off (no permanent hard copy).'
    ],
    examTip:
      'Connect monitors to Topic 5.2 Health: place top of screen at eye level, use anti-glare filters, and follow the 20-20-20 rule to prevent eye strain and neckache.',
    subParts: [
      {
        id: 'ips-panel',
        label: 'Anti-Glare LCD/LED Panel',
        description: 'Millions of RGB sub-pixels backlit by low-energy LEDs.',
        localOffset: [0, 0.65, 0.08]
      },
      {
        id: 'ergo-stand',
        label: 'Adjustable Ergonomic Stand',
        description: 'Raises screen to eye level to prevent back and neck posture strain.',
        localOffset: [0, 0.22, -0.14]
      }
    ],
    soloScale: 1.4,
    cameraOffset: [1.8, 1.4, 2.6]
  },
  {
    id: 'laser_printer',
    name: 'Laser Printer (vs Inkjet & Dot Matrix)',
    shortLabel: 'Laser Printer',
    group: 'external',
    category: 'output',
    categoryLabel: 'External · Hard-Copy Output',
    syllabusCodes: ['1.1', '2.3'],
    topicIds: [1, 2],
    summary:
      'High-speed hard-copy output device that uses a laser beam, electrostatically charged drum, powdered dry toner, and heated fuser rollers to print crisp documents.',
    howItWorks: [
      'A rotating photosensitive drum receives a static electrical charge; a precision laser draws the page image, neutralising charge on printed areas.',
      'Dry powdered toner clings to the charged image, transfers onto paper, and is permanently melted onto fibres by hot fuser rollers.',
      'Compare: Inkjet sprays liquid droplets (great for photos, cheaper upfront); Dot Matrix strikes inked ribbon pins (noisy, prints multi-part carbon forms in dusty garages).'
    ],
    uses: [
      'High-volume school/office text reports, worksheets, and business letters.',
      'Inkjet suits home photos; Dot Matrix suits industrial garages and airline multi-ply invoices.'
    ],
    advantages: [
      'Very fast pages-per-minute (PPM), sharp waterproof text, and lowest cost per page in bulk.',
      'Large toner cartridges last thousands of pages.'
    ],
    disadvantages: [
      'Higher purchase price and bulky footprint than basic inkjet printers.',
      'Less natural colour blending for glossy photographic art prints than high-end inkjets.'
    ],
    examTip:
      'Always match printer to context: High-volume office text -> Laser; Glossy photos -> Inkjet; Dusty/damp garage + multi-part carbon paper -> Dot Matrix.',
    subParts: [
      {
        id: 'paper-tray',
        label: 'Input Paper Cassette',
        description: 'Holds hundreds of A4 sheets fed cleanly into the transfer path.',
        localOffset: [0, 0.08, 0.35]
      },
      {
        id: 'toner-drum',
        label: 'Laser Drum & Toner Bay',
        description: 'Applies powdered dry toner electrostatically before thermal fusing.',
        localOffset: [0, 0.34, 0]
      },
      {
        id: 'output-tray',
        label: 'Output Catch Tray & LCD',
        description: 'Collects fused crisp hard-copy pages.',
        localOffset: [0, 0.56, 0.1]
      }
    ],
    soloScale: 1.35,
    cameraOffset: [2.2, 1.7, 2.4]
  },
  {
    id: 'printer_3d',
    name: '3D Printer (Additive Manufacturing)',
    shortLabel: '3D Printer',
    group: 'external',
    category: 'output',
    categoryLabel: 'External · 3D Output',
    syllabusCodes: ['2.3', '6.3'],
    topicIds: [2, 6],
    summary:
      'Computer-aided manufacturing output device that builds solid three-dimensional physical objects layer by layer from a digital CAD model using melted filament or resin.',
    howItWorks: [
      'Slicing software splits a 3D CAD file into hundreds of thin horizontal 2D cross-section layers.',
      'Stepper motors move the heated extruder nozzle along X, Y, and Z axes, depositing molten PLA/ABS polymer filament onto a heated build plate.',
      'Each thin layer cools and bonds to the layer beneath until the solid prototype is finished.'
    ],
    uses: [
      'Custom medical prosthetics and dental crowns (Topic 6.3), engineering prototypes, spare parts, and architectural scale models.'
    ],
    advantages: [
      'Produces complex custom shapes and hollow geometries cheaply compared to factory tooling moulds.',
      'Minimal material waste compared to subtractive carving.'
    ],
    disadvantages: [
      'Very slow for mass production (hours per single item) and small build volume.',
      'High-grade printers/resins are costly and surfaces show subtle layer lines.'
    ],
    examTip:
      'Mention "builds solid objects layer by layer from CAD designs" — classic use cases include custom prosthetics and rapid prototyping.',
    subParts: [
      {
        id: 'extruder-head',
        label: 'Heated Extruder & Nozzle',
        description: 'Melts polymer filament and deposits thin precision layers.',
        localOffset: [0, 0.68, 0.08]
      },
      {
        id: 'print-bed',
        label: 'Heated Build Plate & Model',
        description: 'Supports the growing layered prototype cleanly during cooling.',
        localOffset: [0, 0.22, 0.08]
      },
      {
        id: 'filament-spool',
        label: 'PLA Filament Spool',
        description: 'Feeds continuous thermoplastic strand into the extruder drive.',
        localOffset: [0.58, 0.72, -0.15]
      }
    ],
    soloScale: 1.35,
    cameraOffset: [2.2, 1.8, 2.5]
  },
  {
    id: 'plotter',
    name: 'Wide-Format CAD Plotter',
    shortLabel: 'CAD Plotter',
    group: 'external',
    category: 'output',
    categoryLabel: 'External · Large Vector Output',
    syllabusCodes: ['2.3'],
    topicIds: [2],
    summary:
      'Specialist large-format hard-copy output device that draws continuous high-precision vector lines onto oversized paper rolls or vinyl for architectural and engineering plans.',
    howItWorks: [
      'Receives vector coordinates (X/Y start, end, curve commands) from CAD software rather than pixelated bitmaps.',
      'A motorised carriage glides horizontally across a wide gantry while rollers advance wide A0/A1 roll paper underneath.',
      'Precision drafting pens or wide-format inkjet nozzles draw crisp continuous lines, dimensions, and blueprints (or cut vinyl signs).'
    ],
    uses: [
      'Architectural building blueprints, bridge engineering schematics, GIS town-planning maps, and large vinyl banners.'
    ],
    advantages: [
      'Prints huge sizes (A1, A0, multi-metre banners) impossible for standard office printers.',
      'Razor-sharp, dimensionally accurate continuous vector lines.'
    ],
    disadvantages: [
      'Very expensive to buy, slow output, and occupies substantial floor space.'
    ],
    examTip:
      'Whenever an IGCSE question asks how an architect outputs large A0/A1 CAD building plans accurately, the answer is always a Plotter.',
    subParts: [
      {
        id: 'pen-carriage',
        label: 'Sliding Vector Pen Carriage',
        description: 'Travels across the wide beam to draw exact CAD coordinates.',
        localOffset: [-0.1, 0.92, 0.08]
      },
      {
        id: 'cad-roll',
        label: 'A0 Blueprint Paper Roll',
        description: 'Continuous wide-format sheet receiving crisp vector schematics.',
        localOffset: [0, 0.72, 0.26]
      }
    ],
    soloScale: 1.25,
    cameraOffset: [2.3, 1.9, 2.6]
  },
  {
    id: 'projector',
    name: 'Multimedia Data Projector',
    shortLabel: 'Projector',
    group: 'external',
    category: 'output',
    categoryLabel: 'External · Presentation Output',
    syllabusCodes: ['2.3', '4.3'],
    topicIds: [2, 4],
    summary:
      'Optical output hardware that projects bright magnified computer images and video onto a large wall or screen for classrooms, auditoriums, and boardrooms.',
    howItWorks: [
      'High-intensity LED, laser, or halide lamps shine through micro-LCD panels or millions of tiny tilting DLP mirrors.',
      'Multi-element optical projection lenses focus and enlarge the image across distances of several metres.',
      'Connects via HDMI or wireless casting to laptops and interactive whiteboards.'
    ],
    uses: [
      'Classroom teaching, business presentations, conference keynotes, and home cinema.'
    ],
    advantages: [
      'Allows large groups of people to view the same screen comfortably from afar.',
      'Ceiling-mounted projectors save valuable desk/floor space.'
    ],
    disadvantages: [
      'Image washes out in bright sunlight unless room blinds are closed.',
      'Replacement lamps can be expensive and cooling fans produce slight noise.'
    ],
    examTip:
      'Remember projectors are ideal when an entire class or audience needs to see software demonstrations simultaneously.',
    subParts: [
      {
        id: 'proj-lens',
        label: 'Optical Projection Lens',
        description: 'Zoom and focus glass assembly enlarging the display beam.',
        localOffset: [-0.28, 0.16, 0.36]
      },
      {
        id: 'proj-vents',
        label: 'Cooling Exhaust & Controls',
        description: 'Dissipates lamp heat cleanly while offering keystone adjustments.',
        localOffset: [0.3, 0.2, 0.0]
      }
    ],
    soloScale: 1.65,
    cameraOffset: [2.0, 1.5, 2.2]
  },
  {
    id: 'speakers',
    name: 'Multimedia Speakers',
    shortLabel: 'Speakers',
    group: 'external',
    category: 'output',
    categoryLabel: 'External · Audio Output',
    syllabusCodes: ['2.3', '4.3'],
    topicIds: [2, 4],
    summary:
      'Electro-acoustic output transducers converting analogue electrical signals from a sound card DAC into audible pressure waves in air.',
    howItWorks: [
      'Analogue audio signals flow into an internal voice coil suspended inside a permanent magnet.',
      'Varying electrical currents push and pull the speaker cone back and forth rapidly, vibrating air molecules as sound.',
      'Two-way studio designs pair a large woofer cone (bass/midrange) with a silk dome tweeter (crisp treble).'
    ],
    uses: [
      'Video conferencing (Topic 4.3), screen-reader accessibility for visually impaired users (Topic 9.1), multimedia presentations, and warning alarms.'
    ],
    advantages: [
      'Multiple people in a room can hear audio alerts, narration, and calls together.',
      'Essential accessibility output for blind or visually impaired users.'
    ],
    disadvantages: [
      'Can disturb nearby workers in quiet offices or libraries unless headphones are used.'
    ],
    examTip:
      'Link speakers to BOTH video conferencing (4.3) and accessibility screen readers (9.1)!',
    subParts: [
      {
        id: 'woofer',
        label: 'Mid-Bass Woofer Cone',
        description: 'Electromagnetic coil vibrates cone to push warm mid/low sound waves.',
        localOffset: [-0.28, 0.25, 0.2]
      },
      {
        id: 'tweeter',
        label: 'Dome Tweeter & Bass Port',
        description: 'Delivers clear high-frequency vocals and acoustic clarity.',
        localOffset: [0.28, 0.52, 0.2]
      }
    ],
    soloScale: 1.55,
    cameraOffset: [2.0, 1.6, 2.3]
  },
  {
    id: 'actuator',
    name: 'Actuator (Control Output Device)',
    shortLabel: 'Actuator',
    group: 'external',
    category: 'output',
    categoryLabel: 'External · Control Output',
    syllabusCodes: ['2.3', '6.2'],
    topicIds: [2, 6],
    summary:
      'Physical electromechanical output device that receives electrical control signals from a microprocessor and converts them into real physical movement (opening valves, moving arms, locking doors).',
    howItWorks: [
      'Sensors feed environmental measurements through an ADC to a computer/microprocessor.',
      'When values cross a programmed threshold, the microprocessor sends a signal (often via a DAC/relay) to the actuator.',
      'Inside a linear actuator, an electric motor rotates a threaded lead screw, extending or retracting a steel piston rod smoothly.'
    ],
    uses: [
      'Opening greenhouse ventilation windows, controlling automatic sliding doors, robotic assembly arms, and central heating motorised valves.'
    ],
    advantages: [
      'Enables computers to physically control real-world machinery automatically, safely, and precisely 24/7.'
    ],
    disadvantages: [
      'Mechanical gears, seals, and motors suffer wear and require periodic maintenance.'
    ],
    examTip:
      'Classic Topic 6.2 control loop formula: Sensor -> ADC -> Microprocessor compares to preset value -> Signal -> Actuator performs physical action.',
    subParts: [
      {
        id: 'stepper-motor',
        label: 'Electric Drive Motor',
        description: 'Converts electrical control signals into precision rotational torque.',
        localOffset: [-0.38, 0.2, 0.0]
      },
      {
        id: 'piston-rod',
        label: 'Linear Steel Piston Rod',
        description: 'Extends and retracts mechanically to open valves, gates, or robotic joints.',
        localOffset: [0.58, 0.22, 0.0]
      }
    ],
    soloScale: 1.65,
    cameraOffset: [2.0, 1.5, 2.2]
  },

  // =========================================================================
  // EXTERNAL HARDWARE: STORAGE MEDIA (3 ITEMS)
  // =========================================================================
  {
    id: 'usb_sd_flash',
    name: 'USB Flash Drive & SD Memory Card',
    shortLabel: 'USB & SD Flash',
    group: 'external',
    category: 'storage',
    categoryLabel: 'External · Solid-State Storage',
    syllabusCodes: ['3.3', '11.1'],
    topicIds: [3, 11],
    summary:
      'Compact, portable, hot-swappable solid-state storage devices using non-volatile NAND flash memory to carry and transfer files between devices.',
    howItWorks: [
      'Both contain a tiny flash controller IC and NAND flash chips with zero moving parts.',
      'USB flash drives plug directly into standard USB ports with an integrated metallic Type-A/C plug.',
      'SD and microSD cards expose flat gold contact pads for digital cameras, drones, smartphones, and dashcams, often with a physical write-protect switch.'
    ],
    uses: [
      'Transferring school homework between home and school, booting OS installers, and storing RAW photos/4K video in digital cameras.'
    ],
    advantages: [
      'Pocket-sized, lightweight, durable (shock-resistant), fast, and plug-and-play across OS platforms.'
    ],
    disadvantages: [
      'Easy to misplace or lose, which poses data-security risks if unencrypted (Topic 8.3) and can spread malware between PCs.'
    ],
    examTip:
      'State "non-volatile solid-state flash memory, compact and rugged" — and note physical loss/malware spread as key risks.',
    subParts: [
      {
        id: 'usb-drive',
        label: 'USB Flash Memory Stick',
        description: 'Metallic Type-A connector housing a compact NAND flash PCB.',
        localOffset: [-0.32, 0.14, 0.0]
      },
      {
        id: 'sd-card',
        label: 'SD / microSD Memory Card',
        description: 'Gold-pinned flash card with write-protect tab for cameras and phones.',
        localOffset: [0.35, 0.1, 0.08]
      }
    ],
    soloScale: 1.9,
    cameraOffset: [1.6, 1.5, 1.9]
  },
  {
    id: 'optical_disc',
    name: 'Optical Media (CD / DVD / Blu-ray Disc)',
    shortLabel: 'CD / DVD / Blu-ray',
    group: 'external',
    category: 'storage',
    categoryLabel: 'External · Optical Storage',
    syllabusCodes: ['3.2'],
    topicIds: [3],
    summary:
      'Removable polycarbonate storage discs storing data as microscopic spiral tracks of pits and lands read by red, infrared, or blue-violet laser beams.',
    howItWorks: [
      'Data is stamped (ROM) or burned into dye/phase-change layers (-R write-once, -RW rewritable) along a single continuous spiral track.',
      'Capacities scale sharply with shorter laser wavelengths: CD ~700 MB (infrared/red), DVD ~4.7 GB (red), Blu-ray 25–50 GB (blue-violet).',
      'Immune to magnetic fields, though physical scratches scatter the laser beam.'
    ],
    uses: [
      'Distributing films/games (Blu-ray/DVD-ROM), medical scan copies, music albums, and read-only legal archives.'
    ],
    advantages: [
      'Very cheap per disc for mass distribution and unaffected by magnetic interference.',
      'ROM/R formats prevent accidental erasure.'
    ],
    disadvantages: [
      'Easily scratched or cracked, slow read/write speeds, and most modern thin laptops lack optical drives.'
    ],
    examTip:
      'Know the three formats: ROM (read-only commercial), R (recordable once), RW (erasable and rewritable multiple times).',
    subParts: [
      {
        id: 'pits-lands',
        label: 'Iridescent Pits & Lands Track',
        description: 'Microscopic spiral grooves modulating reflected laser intensity into bits.',
        localOffset: [0.32, 0.1, 0.25]
      },
      {
        id: 'disc-hub',
        label: 'Central Spindle Ring',
        description: 'Polycarbonate clamping collar supporting high-RPM optical rotation.',
        localOffset: [0, 0.12, 0]
      }
    ],
    soloScale: 1.8,
    cameraOffset: [1.6, 1.6, 1.8]
  },
  {
    id: 'magnetic_tape',
    name: 'Magnetic Tape Cartridge (LTO)',
    shortLabel: 'Magnetic Tape',
    group: 'external',
    category: 'storage',
    categoryLabel: 'External · Sequential Storage',
    syllabusCodes: ['3.1'],
    topicIds: [3],
    summary:
      'High-capacity sequential-access magnetic storage ribbon sealed inside a protective cartridge for long-term enterprise backups and offline archiving.',
    howItWorks: [
      'Inside the cartridge, hundreds of metres of magnetised polyester ribbon wind between supply and take-up reels past stationary read/write heads.',
      'Because data lies sequentially along the tape length, the drive must spool past earlier blocks to reach a file (serial/sequential access).',
      'Modern LTO cartridges hold 12–18+ TB uncompressed and are stored safely off-site against ransomware.'
    ],
    uses: [
      'Bank/hospital overnight batch backups, film studio master archives, and air-gapped off-site disaster recovery.'
    ],
    advantages: [
      'Lowest cost per terabyte of any storage medium with massive archival capacities.',
      'Offline/air-gapped shelf storage protects backups completely from network ransomware.'
    ],
    disadvantages: [
      'Sequential access makes retrieving one single random file very slow compared to HDDs or SSDs.',
      'Requires expensive specialised tape drives and climate-controlled storage.'
    ],
    examTip:
      'Always contrast access methods: Magnetic Tape = Sequential/Serial access (must wind past preceding data); HDD/SSD = Direct/Random access.',
    subParts: [
      {
        id: 'tape-reels',
        label: 'Dual Spooling Tape Reels',
        description: 'Winds long ribbons of magnetised oxide film past tape drive heads.',
        localOffset: [0, 0.18, 0]
      },
      {
        id: 'write-protect',
        label: 'Archive Shell & Lock Tab',
        description: 'Durable cartridge protecting ribbon and preventing accidental overwrites.',
        localOffset: [0.42, 0.16, 0.3]
      }
    ],
    soloScale: 1.7,
    cameraOffset: [1.8, 1.6, 2.0]
  },

  // =========================================================================
  // EXTERNAL HARDWARE: NETWORKING DEVICES (3 ITEMS)
  // =========================================================================
  {
    id: 'router',
    name: 'Wireless Router / Internet Gateway',
    shortLabel: 'Wi-Fi Router',
    group: 'external',
    category: 'network',
    categoryLabel: 'External · Network Hardware',
    syllabusCodes: ['4.1', '4.2', '10.2'],
    topicIds: [4, 10],
    summary:
      'Intelligent networking hardware that inspects IP addresses to forward data packets between different networks (such as a home/school LAN and the Internet WAN).',
    howItWorks: [
      'Maintains a routing table mapping destination IP addresses to the fastest next network hop.',
      'Combines a WAN uplink port (ISP connection), DHCP server (assigns local IP addresses automatically), NAT/Firewall security, and Wi-Fi antennas (WLAN access point).',
      'Rear LAN Ethernet ports act as an integrated switch for wired PCs or printers.'
    ],
    uses: [
      'Connecting homes, schools, and offices to the Internet via an ISP, sharing broadband over Wi-Fi and Ethernet.'
    ],
    advantages: [
      'Routes traffic intelligently across networks and blocks unsolicited external threats via built-in firewall.',
      'Provides both wired LAN and wireless WLAN connectivity in one unit.'
    ],
    disadvantages: [
      'Acts as a single point of failure for internet access; misconfigured Wi-Fi passwords risk unauthorised access.'
    ],
    examTip:
      'State the exact definition for full marks: "A router connects different networks (e.g., LAN to WAN/Internet) and routes data packets using IP addresses."',
    subParts: [
      {
        id: 'wifi-antennas',
        label: 'Dual-Band Wi-Fi Antennas',
        description: 'Broadcasts 2.4 GHz & 5 GHz WLAN radio signals to wireless devices.',
        localOffset: [-0.45, 0.65, -0.25]
      },
      {
        id: 'wan-lan-ports',
        label: 'WAN & 4x LAN RJ45 Ports',
        description: 'Connects ISP modem/fibre uplink and wired Ethernet clients.',
        localOffset: [0.15, 0.14, -0.38]
      },
      {
        id: 'status-leds',
        label: 'Firewall & Link LEDs',
        description: 'Indicates WAN link, Wi-Fi radio activity, and hardware health.',
        localOffset: [0, 0.14, 0.36]
      }
    ],
    soloScale: 1.55,
    cameraOffset: [2.0, 1.5, 2.3]
  },
  {
    id: 'network_switch',
    name: 'Network Switch (vs Hub & Bridge)',
    shortLabel: 'Network Switch',
    group: 'external',
    category: 'network',
    categoryLabel: 'External · Network Hardware',
    syllabusCodes: ['4.1'],
    topicIds: [4],
    summary:
      'Multi-port LAN hardware that learns connected devices’ MAC addresses and sends Ethernet frames exclusively to the intended destination port rather than broadcasting.',
    howItWorks: [
      'When a frame arrives on a port, the switch inspects the destination MAC address and checks its internal MAC address table.',
      'It opens a dedicated full-duplex circuit straight to that recipient port (unicast), preventing packet collisions and preserving bandwidth.',
      'Compare: a legacy Hub broadcasts every packet blindly to all ports (slow, insecure); a Bridge links two LAN segments using the same protocol.'
    ],
    uses: [
      'Linking dozens of desktop PCs, printers, servers, and access points together inside school computer labs and offices (LAN).'
    ],
    advantages: [
      'Far faster and more secure than a hub because frames go only to the intended computer.',
      'Supports simultaneous full-duplex transfers across multiple port pairs.'
    ],
    disadvantages: [
      'More expensive than a basic hub and cannot route between different IP networks on its own (needs a router).'
    ],
    examTip:
      'Guaranteed Topic 4.1 mark: Switch sends packets ONLY to the target device using its MAC address; Hub broadcasts to EVERY connected device.',
    subParts: [
      {
        id: 'rj45-bank',
        label: '16-Port RJ45 Ethernet Bank',
        description: 'Connects twisted-pair Cat6 cables to lab workstations and servers.',
        localOffset: [-0.25, 0.12, 0.3]
      },
      {
        id: 'mac-engine',
        label: 'MAC Address Lookup ASIC',
        description: 'Routes incoming frames directly to the matching destination port.',
        localOffset: [0.35, 0.18, 0.0]
      }
    ],
    soloScale: 1.45,
    cameraOffset: [2.0, 1.5, 2.3]
  },
  {
    id: 'network_bridge_hub',
    name: 'Network Bridge & Legacy Hub',
    shortLabel: 'Bridge & Hub',
    group: 'external',
    category: 'network',
    categoryLabel: 'External · Network Hardware',
    syllabusCodes: ['4.1'],
    topicIds: [4],
    summary:
      'Foundational LAN hardware: a Bridge connects two separate LAN segments using the same protocol to reduce collisions, while a Hub blindly broadcasts incoming signals to all ports.',
    howItWorks: [
      'A Bridge sits between two LAN segments (e.g., Floor 1 and Floor 2) using identical protocols, filtering local traffic so internal frames do not cross unnecessarily.',
      'A Hub acts as a simple physical repeater: any electrical signal entering one port is copied and broadcast to every other connected port simultaneously.',
      'Because a Hub shares one collision domain, modern networks have mostly replaced hubs with intelligent switches.'
    ],
    uses: [
      'Bridges connect two existing wired or wireless LAN segments into one logical network; hubs are seen in legacy/basic lab setups.'
    ],
    advantages: [
      'Bridges isolate local segment traffic cleanly; hubs are inexpensive and require zero setup.'
    ],
    disadvantages: [
      'Hubs cause frequent data collisions, waste bandwidth, and expose packets to all attached devices (security risk).'
    ],
    examTip:
      'Remember Bridge = joins TWO LAN segments using the SAME protocol (whereas a Router connects DIFFERENT networks like LAN to WAN).',
    subParts: [
      {
        id: 'bridge-unit',
        label: '2-Segment LAN Bridge',
        description: 'Filters MAC traffic between two identical-protocol LAN segments.',
        localOffset: [-0.36, 0.14, 0.0]
      },
      {
        id: 'hub-unit',
        label: 'Broadcast Repeater Hub',
        description: 'Copies incoming signals out to every connected port simultaneously.',
        localOffset: [0.38, 0.14, 0.0]
      }
    ],
    soloScale: 1.55,
    cameraOffset: [1.9, 1.5, 2.2]
  }
];

export const HARDWARE_BY_ID: Record<string, HardwareItemSpec> = Object.fromEntries(
  HARDWARE_CATALOG.map((item) => [item.id, item])
);
