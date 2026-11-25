// GENERATED FILE — DO NOT EDIT.
// Source:    packages/checksheets/data/*.template.json
// Generator: packages/checksheets/tools/generate.mjs
// Regenerate with: npm run gen -w packages/checksheets

export interface ChecksheetItem {
  ordinal: number;
  number: string | null;
  regulationRefs: readonly string[];
  /** Sparse: present only where the applicable regulations are class-scoped. */
  regulationRefsByClass?: Readonly<Record<string, readonly string[]>>;
  regulationRaw: string | null;
  guidanceUrl: string | null;
  action: string;
  records: string;
  evidenceRequired: boolean;
}

export interface ChecksheetSection {
  ordinal: number;
  number: string | null;
  title: string;
  items: readonly ChecksheetItem[];
}

/** Everything on the sheet that is not an item; reproduced in place by the app. */
export interface ChecksheetSheet {
  title: string | null;
  evidenceColumnLabel: string | null;
  banner: string | null;
  columnHeaders: readonly string[];
  note: string | null;
  declaration: string | null;
  documentControl: Readonly<Record<string, string>> | null;
  scopeOfAuthorisation: { heading: string | null; text: string | null; confirmation: string | null } | null;
  reference: string | null;
  footer: string | null;
  /** location | handler | cylinder | container: what the sheet is about. */
  kind: 'location' | 'handler' | 'cylinder' | 'container';
  subjectBlockTitle: string | null;
  /** The labels of the block above the items (site block, applicant, PCBU), verbatim. */
  subjectBlock: readonly { label: string; options?: readonly string[] }[];
  unitBlockTitle: string | null;
  /** Per-unit labels (a cylinder batch); null when the sheet has no units. */
  unitBlock: readonly { label: string }[] | null;
  authorisation: string | null;
  /** The certificate tab's wording for this kind; null for the location sheets (they share render-certificate). */
  certificate: Record<string, unknown> | null;
}

export interface ChecksheetTemplate {
  code: string;
  title: string;
  psReference: string | null;
  classScope: readonly string[];
  revision: number;
  status: 'draft' | 'current' | 'superseded';
  sheet: ChecksheetSheet;
  /** Sparse per-class overlay for sheet fields that differ by class family. */
  sheetByClass?: Readonly<Record<string, Partial<ChecksheetSheet>>>;
  sections: readonly ChecksheetSection[];
}

const EMPTY_SHEET: ChecksheetSheet = {
  title: null, evidenceColumnLabel: null, banner: null, columnHeaders: [], note: null,
  declaration: null, documentControl: null, scopeOfAuthorisation: null, reference: null, footer: null,
  kind: 'location', subjectBlockTitle: null, subjectBlock: [], unitBlockTitle: null, unitBlock: null,
  authorisation: null, certificate: null,
};

/** Sheet nodes for a class family: the overlay's non-null fields over the base. */
export function sheetFor(t: ChecksheetTemplate, classKey?: string): ChecksheetSheet {
  const base = { ...EMPTY_SHEET, ...t.sheet };
  const o = classKey ? t.sheetByClass?.[classKey] : undefined;
  if (!o) return base;
  const out: ChecksheetSheet = { ...base };
  for (const [k, v] of Object.entries(o)) if (v !== null && v !== undefined) (out as any)[k] = v;
  return out;
}

export const CHECKSHEET_TEMPLATES: readonly ChecksheetTemplate[] = [
  {
    "code": "ch-class-6-handler-assessment",
    "title": "HANDLER ASSESSMENT CHECKSHEET",
    "psReference": "Health and Safety at Work (Hazardous Substances—Certified Handler Compliance Certification) Performance Standard",
    "classScope": [],
    "revision": 1,
    "status": "draft",
    "sheet": {
      "title": "HANDLER ASSESSMENT CHECKSHEET",
      "evidenceColumnLabel": null,
      "banner": null,
      "columnHeaders": [
        "Performance Standard Ref",
        "Competence Requirement",
        "Certifier Comments"
      ],
      "note": null,
      "declaration": "I hereby attest to having thoroughly examined the evidence and conducted a meticulous compliance assessment in strict adherence to Regulation 4.1, 6.23, and Regulation 9.3, 13.9, or 14.3 outlined in the Health and Safety at Work (Hazardous Substances) Regulations 2017. It is affirmed that all photographic documentation referenced within the assessment was captured by myself, serving as the compliance certifier, during the site visit indicated at the specified address, unless stated otherwise within the report (IPS Clause 21(4)). Furthermore, it is duly noted that appropriate Personal Protective Equipment (PPE) was consistently utilized on-site, in accordance with IPS Clause 21(1)(d). The issuance of the certificate has been rigorously verified through a comprehensive inquiry, inspection, assessment, or examination, as comprehensively detailed within this assessment report. I can confidently declare the absence of any conflicts of interest in the execution of my responsibilities as a compliance certifier, as stipulated by IPS Clause 23(1).",
      "documentControl": {
        "Version": "3",
        "Owner": "BW",
        "Updated": "19/08/2023"
      },
      "scopeOfAuthorisation": null,
      "reference": null,
      "footer": null,
      "kind": "handler",
      "subjectBlockTitle": "Applicant Details",
      "subjectBlock": [
        {
          "label": "Name"
        },
        {
          "label": "Company"
        },
        {
          "label": "Address"
        },
        {
          "label": "Duration of Assessment"
        },
        {
          "label": "Phone number"
        },
        {
          "label": "Email Address"
        },
        {
          "label": "DOB"
        },
        {
          "label": "Home Address"
        },
        {
          "label": "Application type",
          "options": [
            "New Applicant",
            "Renewal",
            "Change of scope"
          ]
        },
        {
          "label": "Scope of Certification"
        },
        {
          "label": "Date and time of the written assessment"
        },
        {
          "label": "Subject Area Covered"
        },
        {
          "label": "Assessment of answers"
        }
      ],
      "unitBlockTitle": null,
      "unitBlock": null,
      "authorisation": "handler-class-6",
      "certificate": {
        "documentTitle": "COMPLIANCE CERTIFICATE\nCertified Handler\nIssued in accordance with regulations 4.1 and 6.23 and regulation 9.3, 13.9 or 14.3 of the Health and Safety at Work (Hazardous Substances) Regulations 2017",
        "certifiesThat": "This certificate certifies that the requirements for a Certified Handler Certificate have been met",
        "fields": [
          "Unique Register Number",
          "Certificate Number",
          "Company/Legal Entity",
          "Full Name",
          "Date of Birth",
          "Email Address",
          "Home Address",
          "Postal Address"
        ],
        "tables": [
          {
            "title": "Substances",
            "columns": [
              "Name",
              "Classes",
              "Lifecycles"
            ]
          }
        ],
        "scopeHeading": "Scope of Certification",
        "scopeText": "This Certificate is limited to activities undertaken by the PCBU for the Toxic substance listed above.",
        "dateLabels": [
          "Issued Date",
          "Effective From",
          "Expiry date"
        ],
        "signature": [
          "Bryan Wilson (CMEng, Beng, MBA)",
          "Worksafe Authorised Compliance Certifier (TST100250)",
          "compliancecertifier@assuresafety.co.nz"
        ],
        "issuerStatement": "This certificate is issued by Bryan Wilson, being an individual compliance certifier authorised by WorkSafe New Zealand under regulation 6.8 of the Health and Safety at Work (Hazardous Substances) Regulations 2017, in accordance with regulation 6.8(2)(a) to (d) of those regulations."
      }
    },
    "sections": [
      {
        "ordinal": 1,
        "number": "5",
        "title": "Performance Standard clause 5",
        "items": [
          {
            "ordinal": 1,
            "number": "5(1)(a)",
            "regulationRefs": [],
            "regulationRaw": "5(1)(a)",
            "guidanceUrl": null,
            "action": "Verification of full legal name of the applicant",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "5(1)(b)",
            "regulationRefs": [],
            "regulationRaw": "5(1)(b)",
            "guidanceUrl": null,
            "action": "Document provided for the purpose of demonstrating compliance with the competency requirements relates to the applicant",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "5(1)(c)",
            "regulationRefs": [],
            "regulationRaw": "5(1)(c)",
            "guidanceUrl": null,
            "action": "Lifecycle phase to be considered",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "5(2)",
            "regulationRefs": [],
            "regulationRaw": "5(2)",
            "guidanceUrl": null,
            "action": "Qualifications provided",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "5(2)(a)",
            "regulationRefs": [],
            "regulationRaw": "5(2)(a)",
            "guidanceUrl": null,
            "action": "Method of Further assessment if applicable",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": "5(2)(b)",
            "regulationRefs": [],
            "regulationRaw": "5(2)(b)",
            "guidanceUrl": null,
            "action": "Competence requirements covered by further assessment",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 7,
            "number": "5(3)",
            "regulationRefs": [],
            "regulationRaw": "5(3)",
            "guidanceUrl": null,
            "action": "Evidence of Practical Knowledge",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 8,
            "number": "5(4)",
            "regulationRefs": [],
            "regulationRaw": "5(4)",
            "guidanceUrl": null,
            "action": "Third party assessment provided\nCarried out by person of sufficient Knowledge\nMethod used for the assessment\nSatisfied with the results of the assessment",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 9,
            "number": "5(7)",
            "regulationRefs": [],
            "regulationRaw": "5(7)",
            "guidanceUrl": null,
            "action": "Request for further Information",
            "records": "",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 2,
        "number": "6",
        "title": "Performance Standard clause 6",
        "items": [
          {
            "ordinal": 1,
            "number": "6(2)(a)",
            "regulationRefs": [],
            "regulationRaw": "6(2)(a)",
            "guidanceUrl": null,
            "action": "Knowledge of hazard classification numbering system set out in the Hazardous Substances (Classification) Notice 2017",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "6(2)(v)",
            "regulationRefs": [],
            "regulationRaw": "6(2)(v)",
            "guidanceUrl": null,
            "action": "The classifications of the substance, including its subsidiary properties, such as flammability; and",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of the relevant parts of the UN Model Regulations",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of requirements regarding the storage and transport of the substance",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of signage requirements",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of requirements imposed under the HSNO Act on the substance, whether by a hazardous substance notice issued by the EPA or as controls applying to the relevant individual approvals or imposed on the relevant group standards, as applicable.",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 7,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of the symptoms of poisoning by the substance",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 8,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of the exposure routes, pathways and risk management of the substance",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 9,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Good understanding of the mode of action, symptoms of poisoning and appropriate first aid; and",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 10,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of equipment handling techniques",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 11,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of equipment calibration and maintenance, where applicable",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 12,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Knowledge of material handling techniques for the correct use and disposal of the substance",
            "records": "",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 3,
        "number": "7",
        "title": "Performance Standard clause 7",
        "items": [
          {
            "ordinal": 1,
            "number": "7 (2)(a)",
            "regulationRefs": [],
            "regulationRaw": "7 (2)(a)",
            "guidanceUrl": null,
            "action": "Sufficient knowledge of controlled substance licence requirements",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "7(2)(b)",
            "regulationRefs": [],
            "regulationRaw": "7(2)(b)",
            "guidanceUrl": null,
            "action": "Tracking requirements for the substance (through all relevant life cycle phases), including the requirement to retain records",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "7(2)(d)",
            "regulationRefs": [],
            "regulationRaw": "7(2)(d)",
            "guidanceUrl": null,
            "action": "Documentation and information requirements (for example, requirements related to labelling and safety data sheets);",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "7(2)(e)",
            "regulationRefs": [],
            "regulationRaw": "7(2)(e)",
            "guidanceUrl": null,
            "action": "Personal protective equipment requirements",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "7(2)(f)",
            "regulationRefs": [],
            "regulationRaw": "7(2)(f)",
            "guidanceUrl": null,
            "action": "Knowledge of controls relating to equipment and locations under the personal control of a certified handler, if applicable",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": "7(2)(g)",
            "regulationRefs": [],
            "regulationRaw": "7(2)(g)",
            "guidanceUrl": null,
            "action": "Knowledge requirements related to the segregation of incompatible substances and materials",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 7,
            "number": "7(2)(h)",
            "regulationRefs": [],
            "regulationRaw": "7(2)(h)",
            "guidanceUrl": null,
            "action": "Knowledge of requirements relating to certified handler activities imposed by any hazardous substances notice issued by the EPA",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 8,
            "number": "7(2)(j)",
            "regulationRefs": [],
            "regulationRaw": "7(2)(j)",
            "guidanceUrl": null,
            "action": "Knowledge of the prescribed exposure standards applying to the substance",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 9,
            "number": "7(2)(k)",
            "regulationRefs": [],
            "regulationRaw": "7(2)(k)",
            "guidanceUrl": null,
            "action": "Knowledge of packaging requirements",
            "records": "",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 4,
        "number": "8",
        "title": "Performance Standard clause 8",
        "items": [
          {
            "ordinal": 1,
            "number": "8(1)(a)(i)",
            "regulationRefs": [],
            "regulationRaw": "8(1)(a)(i)",
            "guidanceUrl": null,
            "action": "Knowledge of the precautions required to prevent injury or illness to any person at the workplace caused by the substance; and",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "8(1)(a)(ii)",
            "regulationRefs": [],
            "regulationRaw": "8(1)(a)(ii)",
            "guidanceUrl": null,
            "action": "Knowledge in the procedures to adopt in an emergency involving the substance",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "8(1)(b)",
            "regulationRefs": [],
            "regulationRaw": "8(1)(b)",
            "guidanceUrl": null,
            "action": "Knowledge in the procedures to adopt in an emergency involving the substance; and working knowledge of, the procedures and plant (including personal protective equipment) necessary to manage the substance at the workplace for which the applicant is to be a certified handler",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "8(2)(a)",
            "regulationRefs": [],
            "regulationRaw": "8(2)(a)",
            "guidanceUrl": null,
            "action": "Knowledge in the appropriate risk management process to be followed, including the hierarchy of controls",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "8(2)(b)",
            "regulationRefs": [],
            "regulationRaw": "8(2)(b)",
            "guidanceUrl": null,
            "action": "The correct use of personal protective equipment",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": "8(2)(c)",
            "regulationRefs": [],
            "regulationRaw": "8(2)(c)",
            "guidanceUrl": null,
            "action": "Knowledge in the requirement to control adverse effects",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 7,
            "number": "8(2)(d)",
            "regulationRefs": [],
            "regulationRaw": "8(2)(d)",
            "guidanceUrl": null,
            "action": "Provisions of the emergency response plan including any emergency procedures and response measures",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 8,
            "number": "8(2)(e)",
            "regulationRefs": [],
            "regulationRaw": "8(2)(e)",
            "guidanceUrl": null,
            "action": "If the Regulations do not require an emergency response plan at the workplace for which the applicant is to be a certified handler, the layout of the workplace including assembly points, the list of actions to be carried out and the key personnel to contact in case of an emergency; and",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 9,
            "number": "8(2)(f)",
            "regulationRefs": [],
            "regulationRaw": "8(2)(f)",
            "guidanceUrl": null,
            "action": "First aid measures",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 10,
            "number": "8(2)(g)",
            "regulationRefs": [],
            "regulationRaw": "8(2)(g)",
            "guidanceUrl": null,
            "action": "Precautions and safety considerations",
            "records": "",
            "evidenceRequired": false
          }
        ]
      }
    ]
  },
  {
    "code": "ci-cylinder-importation-fern",
    "title": "Compliance Certifier Checklist — Cylinder Importation",
    "psReference": "Health and Safety at Work (Hazardous Substances) Regulations 2017, regulation 15.16",
    "classScope": [],
    "revision": 1,
    "status": "draft",
    "sheet": {
      "title": "Compliance Certifier Checklist — Cylinder Importation",
      "evidenceColumnLabel": null,
      "banner": null,
      "columnHeaders": [
        "Item",
        "Check",
        "Records",
        "Comments",
        "Evidence"
      ],
      "note": null,
      "declaration": null,
      "documentControl": null,
      "scopeOfAuthorisation": null,
      "reference": null,
      "footer": null,
      "kind": "cylinder",
      "subjectBlockTitle": "Details of PCBU",
      "subjectBlock": [
        {
          "label": "Company/Legal Entity"
        },
        {
          "label": "Postal Address"
        },
        {
          "label": "Physical Address"
        },
        {
          "label": "Business Contact Number"
        },
        {
          "label": "NZBN"
        },
        {
          "label": "Full Name of PCBU"
        },
        {
          "label": "Email Address"
        },
        {
          "label": "Contact"
        }
      ],
      "unitBlockTitle": "Cylinder Details",
      "unitBlock": [
        {
          "label": "Certificate Number"
        },
        {
          "label": "FERN"
        },
        {
          "label": "Country of Manufacturer"
        },
        {
          "label": "Name of Manufacturer"
        },
        {
          "label": "Charging Pressure at 15 degrees Celsius (Permanent Gas)"
        },
        {
          "label": "Mass of Dry Powder"
        },
        {
          "label": "Gross Weight"
        },
        {
          "label": "Empty Weight"
        },
        {
          "label": "S/N"
        },
        {
          "label": "Number of Cylinders"
        },
        {
          "label": "Water Capacity (L)"
        },
        {
          "label": "Design Standard"
        },
        {
          "label": "Gas Traffic"
        },
        {
          "label": "Working Pressure"
        },
        {
          "label": "Test Pressure"
        },
        {
          "label": "Model Number"
        }
      ],
      "authorisation": "cylinder-importation",
      "certificate": {
        "documentTitle": "COMPLIANCE CERTIFICATE\nCylinder Importation \nIssued in accordance with regulations 6.23 and 15.16 of the Health and Safety at Work (Hazardous Substances) Regulations 2017",
        "certifiesThat": "This certificate certifies that the requirements prescribed in regulation 15.16 for a cylinder importation compliance certificate have been met",
        "fields": [
          "Unique Register Number",
          "Certificate Number",
          "Company/Legal Entity",
          "Postal Address",
          "Physical Address",
          "Business Contact Number",
          "NZBN",
          "Full Name of PCBU",
          "Email Address",
          "Contact"
        ],
        "unitTitle": "Cylinder Details",
        "unitFields": [
          "FERN",
          "Country of Manufacturer",
          "Number of Cylinders",
          "Water Capacity",
          "Design Standard",
          "Gas Traffic",
          "Test Pressure",
          "Charging Pressure",
          "Model",
          "Mass of Dry Powder"
        ],
        "dateLabels": [
          "Issued Date",
          "Effective From"
        ],
        "signature": [
          "Bryan Wilson",
          "Worksafe Authorised Compliance Certifier (TST100250)",
          "Issued by an individual compliance certifier authorised by WorkSafe under regulation 6.8."
        ]
      }
    },
    "sections": [
      {
        "ordinal": 1,
        "number": null,
        "title": "Cylinder Importation",
        "items": [
          {
            "ordinal": 1,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Photo evidence of compliance",
            "records": "Photographs",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Visual inspection",
            "records": "",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Repaired Cylinders",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Standard applying to the design",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Manufacturing certificate from a recognised inspection agency",
            "records": "Issuing agency : Date of Issue:",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Visual Inspection",
            "records": "",
            "evidenceRequired": true
          }
        ]
      }
    ]
  },
  {
    "code": "ci-unrtdg-cylinder-importation",
    "title": "Compliance Certifier Checklist — Un Cylinder Importation",
    "psReference": "Health and Safety at Work (Hazardous Substances) Regulations 2017, regulation 15.3(3)",
    "classScope": [],
    "revision": 1,
    "status": "draft",
    "sheet": {
      "title": "Compliance Certifier Checklist — Un Cylinder Importation",
      "evidenceColumnLabel": null,
      "banner": null,
      "columnHeaders": [
        "Item",
        "Check",
        "Records",
        "Comments",
        "Evidence"
      ],
      "note": null,
      "declaration": null,
      "documentControl": null,
      "scopeOfAuthorisation": null,
      "reference": null,
      "footer": null,
      "kind": "cylinder",
      "subjectBlockTitle": "Details of PCBU",
      "subjectBlock": [
        {
          "label": "Company/Legal Entity"
        },
        {
          "label": "Postal Address"
        },
        {
          "label": "Physical Address"
        },
        {
          "label": "Business Contact Number"
        },
        {
          "label": "NZBN"
        },
        {
          "label": "Full Name of PCBU"
        },
        {
          "label": "Email Address"
        },
        {
          "label": "Contact"
        }
      ],
      "unitBlockTitle": "Cylinder Details",
      "unitBlock": [
        {
          "label": "Batch/Serial Number"
        },
        {
          "label": "Country of Manufacturer"
        },
        {
          "label": "Number of Cylinders"
        },
        {
          "label": "Inspection Agency"
        },
        {
          "label": "Water Capacity"
        },
        {
          "label": "Design Standard"
        },
        {
          "label": "Gas Traffic"
        },
        {
          "label": "Test Pressure"
        },
        {
          "label": "Charging Pressure"
        },
        {
          "label": "Wall thickness"
        },
        {
          "label": "Neck Thread"
        }
      ],
      "authorisation": "cylinder-importation-un",
      "certificate": {
        "documentTitle": "COMPLIANCE CERTIFICATE\nCylinder Importation (FERN)\nIssued in accordance with regulations 6.23 and 15.16(1) of the Health and Safety at Work (Hazardous Substances) Regulations 2017",
        "certifiesThat": "This certificate certifies that the requirements prescribed in regulation 15(4) and 15(3A) for a cylinder importation (low-pressure fire extinguisher) compliance certificate have been met",
        "fields": [
          "Unique Register Number",
          "Certificate Number",
          "Company/Legal Entity",
          "Postal Address",
          "Physical Address",
          "Business Contact Number",
          "NZBN",
          "Full Name of PCBU",
          "Email Address",
          "Contact"
        ],
        "unitTitle": "Cylinder Details",
        "unitFields": [
          "FERN",
          "Country of Manufacturer",
          "Number of Cylinders",
          "Water Capacity",
          "Manufacturer",
          "Design Standard",
          "Gas Traffic",
          "Test Pressure",
          "Charging Pressure",
          "Wall thickness",
          "Nozzle Orifice Diameter"
        ],
        "dateLabels": [
          "Issued Date",
          "Effective From"
        ],
        "signature": [
          "Bryan Wilson",
          "Worksafe Authorised Compliance Certifier (TST100250)",
          "Issued by an individual compliance certifier authorised by WorkSafe under regulation 6.8."
        ]
      }
    },
    "sections": [
      {
        "ordinal": 1,
        "number": null,
        "title": "Un Cylinder Importation",
        "items": [
          {
            "ordinal": 1,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Photo evidence of compliance to marking requirements in clause 6.2.2.7.1 to 5 of UNRTDG Model regulations",
            "records": "Photographs",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Visual inspection",
            "records": "",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Repaired Cylinders",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Standard applying to the design",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Manufacturing certificate from a recognised inspection agency",
            "records": "Issuing agency : Date of Issue:",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": null,
            "regulationRefs": [],
            "regulationRaw": null,
            "guidanceUrl": null,
            "action": "Visual Inspection",
            "records": "",
            "evidenceRequired": true
          }
        ]
      }
    ]
  },
  {
    "code": "scs-process-containers",
    "title": "Process container compliance check sheet",
    "psReference": "HSW (Hazardous Substances) Regulations 2017 Part 17; Schedule 1 cl 41-50; SWI-17; SWI-18; IPS 2019",
    "classScope": [],
    "revision": 1,
    "status": "current",
    "sheet": {
      "title": "Check sheet: Stationary container system that includes a process container (Part 17, HSW (Hazardous Substances) Regulations 2017)",
      "evidenceColumnLabel": "Evidence Portfolio",
      "banner": "Part A applies to every process container; Part B only to pre-2006 (existing) systems; Part C is the certification outcome",
      "columnHeaders": [
        "Item",
        "Regulation",
        "Requirement and verification",
        "Records",
        "Comments"
      ],
      "note": "NB: Non compliances are in red",
      "declaration": "I verify that I have examined the evidence and conducted the compliance audit as per Regulation 17.91 of the Health and Safety at Work (Hazardous Substances) Regulations 2017. All photographs in the report were personally taken by me at the specified site on the date of the report, unless stated otherwise within the report (IPS Clause 21(4)).Please note that this audit utilized an iPad and tape measure, with appropriate personal protective equipment worn on-site (IPS Clause 21(1)(d)).The issuance of a compliance certificate has been validated through inquiry, inspection, assessment, or examination, as detailed in this report (IPS Clause 21(1)(e)). In accordance with r.6.22(2) and IPS Clause 23(1), I affirm that I have assessed and found no conflict of interest or reasonably foreseeable conflict of interest in performing my duties as a compliance certifier/proxy. Site Assessor confirmation (Digital signature) IPS Clause 21(5)",
      "documentControl": {
        "Owner": "BW",
        "Revision": "1",
        "Status": "Current",
        "Date of last revision": "2026-11-25"
      },
      "scopeOfAuthorisation": {
        "heading": "Scope of Authorisation",
        "text": "Process Containers: Stationary container systems that include process containers [Regulation 17.91(2)(e), Health and Safety at Work (Hazardous Substances) Regulations 2017]",
        "confirmation": "I can confirm that I have checked that the certification process has been carried within my scope of authorisation. Site Assessor confirmation (Digital signature) IPS Clause 21(5)"
      },
      "reference": "HSW (HS) Regulations of 2017; Health and Safety at Work (Hazardous Substances—Validity Periods of Compliance Certificates for Stationary Container Systems) Safe Work Instrument 2018",
      "footer": "Section 1/1",
      "kind": "container",
      "subjectBlockTitle": "Details of PCBU and Process Container",
      "subjectBlock": [
        {
          "label": "Legal Entity Name"
        },
        {
          "label": "Trading as Name"
        },
        {
          "label": "Site / Location Address"
        },
        {
          "label": "Postal Address"
        },
        {
          "label": "Business Phone Number"
        },
        {
          "label": "Business Email Address"
        },
        {
          "label": "NZBN"
        },
        {
          "label": "Manager Name"
        },
        {
          "label": "Direct Dial Number and/or Mobile Number"
        },
        {
          "label": "Container ID / Name"
        },
        {
          "label": "Container Type",
          "options": [
            "Mixing vessel",
            "Reactor",
            "Distillation column",
            "Drier",
            "Dip tank",
            "Vat",
            "Other"
          ]
        },
        {
          "label": "Configuration (open / closed, above / below ground, fixed / movable)"
        },
        {
          "label": "Water Capacity (L)"
        },
        {
          "label": "Open Containers: Area Exposed to Air (m²)"
        },
        {
          "label": "Hazardous Substance(s), HSNO Classifications and Approval Numbers"
        },
        {
          "label": "Operating Pressure and Temperature Range"
        },
        {
          "label": "Design Code / Standard / SWI"
        },
        {
          "label": "Year of Manufacture"
        },
        {
          "label": "Materials of Construction"
        },
        {
          "label": "PECPR 1999 Certificate of Inspection (number and expiry)"
        },
        {
          "label": "Secondary Containment (capacity, shared with what)"
        },
        {
          "label": "Other Elements in the System (tank, dispenser, vapouriser, burner)"
        },
        {
          "label": "In Service Before 1 July 2006 (evidence)"
        },
        {
          "label": "WorkSafe Compliance Plan (reference, approval date, expiry)"
        },
        {
          "label": "Previous Certificate (number, issuer, expiry)"
        }
      ],
      "unitBlockTitle": null,
      "unitBlock": null,
      "authorisation": "scs-process-containers",
      "certificate": {
        "documentTitle": "COMPLIANCE CERTIFICATE\nStationary Container System: Process Container\nIssued in accordance with regulations 6.23, 17.91 and 17.97 of the Health and Safety at Work (Hazardous Substances) Regulations 2017",
        "certifiesThat": "This certificate certifies that the stationary container system that includes the process container described below meets the requirements prescribed in regulation 17.91(2)(e)",
        "fields": [
          "Unique Register Number",
          "Certificate Number",
          "Legal Entity Name",
          "Container ID / Name",
          "Site / Location Address",
          "Water Capacity (L)",
          "Hazardous Substance(s), HSNO Classifications and Approval Numbers",
          "Design Code / Standard / SWI",
          "Year of Manufacture"
        ],
        "dateLabels": [
          "Issued Date",
          "Expiry date"
        ],
        "signature": [
          "Bryan Wilson",
          "Worksafe Authorised Compliance Certifier (TST100250)",
          "Issued by an individual compliance certifier authorised by WorkSafe under regulation 6.8."
        ]
      }
    },
    "sections": [
      {
        "ordinal": 1,
        "number": "S1",
        "title": "SCREENING AND SCOPE — Is it a process container under Part 17?",
        "items": [
          {
            "ordinal": 1,
            "number": "S-01",
            "regulationRefs": [
              "r 3 \"process container\"",
              "r 3 \"stationary container system\""
            ],
            "regulationRaw": "r 3 \"process container\"; r 3 \"stationary container system\"",
            "guidanceUrl": null,
            "action": "[All process containers] A process container is a stationary container, standing alone or part of a stationary container system, that contains (or is intended to contain) a hazardous substance in the course of manufacture or use of the substance — for example a mixing container, reaction vessel, distillation column, drier or dip tank. Verify: Confirm the container processes the substance (mixes, reacts, distils, dries, dips, treats) rather than stores it. A container that only stores is a stationary tank (use the tank check sheet). Packages, IBCs and transportable containers are not process containers.",
            "records": "Process description or P&ID showing the container's function; Photograph of the container in place; Substance list for the process",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "S-02",
            "regulationRefs": [
              "17.1(2)(b)",
              "17.1(2)(c)",
              "17.1(2)(d)"
            ],
            "regulationRaw": "r 17.1(2)(b); r 17.1(2)(c); r 17.1(2)(d)",
            "guidanceUrl": null,
            "action": "[All process containers] Part 17 does not apply to a process container that is required to comply with the Pressure Equipment, Cranes, and Passenger Ropeways Regulations 1999 (PECPR) AND is constructed of fire-resistant material; nor to a system only intended to contain solids, or only class 6.1E, 6.3A, 6.3B or 6.4A substances with no other classification; nor to a system forming an integral part of a refrigerating unit. Verify: Test each exclusion. If one applies, record which and why, mark the rest of the sheet N/A and do not issue a Part 17 certificate. Both PECPR and fire-resistant material are needed for the (2)(b) exclusion.",
            "records": "PECPR registration / certificate of inspection (if claimed); Material of construction record (fire resistance); SDS section 2 / HSNO classification of every substance",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "S-03",
            "regulationRefs": [
              "17.1(3)(a)",
              "17.1(3)(b)"
            ],
            "regulationRaw": "r 17.1(3)(a); r 17.1(3)(b)",
            "guidanceUrl": null,
            "action": "[All process containers] Part 17 applies from each point where the substance enters the stationary container system up to each point where it enters another container controlled under the Regulations, a Gas Act distribution system, a pipeline under the Pipelines Regulations 1999, or a vehicle/ship/aircraft fuel or transport system. Verify: Mark the system boundary — entry points, exit points, and every item of associated equipment, pipework and fittings inside it. Everything inside the boundary is assessed on this sheet.",
            "records": "Marked-up P&ID or sketch showing the system boundary; List of equipment, pipework and fittings inside the boundary",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 2,
        "number": "S2",
        "title": "SCREENING AND SCOPE — Certificate, authorisation and routing",
        "items": [
          {
            "ordinal": 1,
            "number": "S-04",
            "regulationRefs": [
              "17.90(1)",
              "17.90(2)(b)",
              "17.90(3)"
            ],
            "regulationRaw": "r 17.90(1); r 17.90(2)(b); r 17.90(3)",
            "guidanceUrl": null,
            "action": "[All process containers] A hazardous substance must not be put into the system unless it is certified, where the system includes a process container that is: below ground (any hazardous substance); or contains a hazardous gas with a water capacity greater than 250 L; or contains a hazardous liquid with a water capacity greater than 1,000 L. This does not apply to LPG. Verify: Record the water capacity and phase. If none of the triggers apply, a certificate is not required — the sheet may still be used as an assurance assessment, but say so on the report.",
            "records": "Nameplate photograph or drawing showing water capacity; Capacity calculation where no nameplate; SDS showing physical state of the substance",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "S-05",
            "regulationRefs": [
              "6.22(1)",
              "6.22(2)",
              "6.22(3)"
            ],
            "regulationRaw": "r 6.22(1); r 6.22(2); r 6.22(3)",
            "guidanceUrl": null,
            "action": "[All process containers] A certificate may be issued only within the scope of the certifier's authorisation, and not by a certifier who is or has been responsible for, or has a financial interest in, the design, planning or construction of the thing being certified. Verify: Confirm the matter is within TST100250's stationary container systems scope (process containers, r 17.91(2)(e)). Out of scope: separate design certification, fabricator certification, vapourisers, burners, installations burning class 3.1, ship-to-tank transfer lines. Record a declaration of independence.",
            "records": "WorkSafe register extract showing current scope; Signed independence declaration for this job",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "S-06",
            "regulationRefs": [
              "17.91(2)(b)",
              "17.91(2)(f)",
              "17.91(2)(g)",
              "17.91(2)(h)",
              "17.91(2)(m)"
            ],
            "regulationRaw": "r 17.91(2)(b); r 17.91(2)(f); r 17.91(2)(g); r 17.91(2)(h); r 17.91(2)(m)",
            "guidanceUrl": null,
            "action": "[All process containers] Where the system also includes a stationary tank, vapouriser, subpart 11 installation, burner or dispenser, the certificate must also cover those elements against their own requirements. Verify: List every other element in the system. Assess stationary tanks and dispensers on their own check sheets; anything outside the certifier's scope (vapourisers, burners, subpart 11) needs another certifier — record who.",
            "records": "System element list; Reference to the other check sheets / certificates used",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "S-07",
            "regulationRefs": [
              "17.2",
              "17.89(a)",
              "17.89(b)"
            ],
            "regulationRaw": "r 17.2; r 17.89(a); r 17.89(b)",
            "guidanceUrl": null,
            "action": "[All process containers] Route the assessment: an existing (pre-1 July 2006) system also completes Part B; a system with a previous certificate checks whether that certificate became invalid (repair or alteration other than minor, replacement, relocation, change of service). Verify: Answer: (1) Was this system in service, or under construction to its design, before 1 July 2006? If yes, complete Part B. (2) Is there a previous certificate? If yes, complete A-23. Everyone completes Part A.",
            "records": "Answers recorded on the cover sheet; Previous certificate copy (if any)",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 3,
        "number": "A1",
        "title": "PART A — REQUIREMENTS FOR ALL PROCESS CONTAINERS — Design, construction and materials",
        "items": [
          {
            "ordinal": 1,
            "number": "A-01",
            "regulationRefs": [
              "17.3(b)",
              "17.4(1)"
            ],
            "regulationRaw": "r 17.3(b); r 17.4(1)",
            "guidanceUrl": null,
            "action": "[All process containers] All parts of the system must be designed, constructed, installed, operated, maintained, inspected, tested and repaired so that it contains the substance (including any diluent or desensitising agent) without leakage under all likely operating temperatures, pressures, stresses and loadings (including seismic and wind) and environmental conditions — judged by accepted engineering principles and practice. Verify: Identify the design basis. Compare design pressure and temperature with the operating envelope. Inspect foundations, supports and anchorage for seismic restraint. Walk the container: no leaks, weeps, staining, corrosion, bulging, cracked welds or damaged linings.",
            "records": "Design data sheet / drawings / manufacturer's data; Operating pressure and temperature range (process records); Seismic restraint or anchorage detail, or engineer's statement; Dated photographs of shell, welds/joints, supports and base",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "A-02",
            "regulationRefs": [
              "17.4(2)(a)"
            ],
            "regulationRaw": "r 17.4(2)(a)",
            "guidanceUrl": null,
            "action": "[All process containers] Parts in contact with the substance must be able to contain it in the environmental conditions and temperature range the system is designed for, or that the substance itself requires. Verify: Check the design temperature range against heating/cooling duty and any storage conditions on the SDS (e.g. keep below a set temperature, keep from freezing). Check heating/cooling controls and alarms.",
            "records": "Design temperature range; SDS section 7 (handling and storage conditions); Temperature control / alarm records",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "A-03",
            "regulationRefs": [
              "17.4(2)(b)",
              "17.91(2)(a)(ii)"
            ],
            "regulationRaw": "r 17.4(2)(b); r 17.91(2)(a)(ii)",
            "guidanceUrl": null,
            "action": "[All process containers] Materials used in construction, maintenance or repair must not react with the substance, or interact so as to significantly affect or weaken the system; the system must be constructed of materials compatible with every substance it is likely to contain. Verify: For each substance on the certificate, check shell, lining, gaskets, seals, hoses and sight glass against the SDS and a chemical resistance reference. Look for signs of attack (softening, swelling, pitting).",
            "records": "Materials of construction list (shell, lining, gaskets, seals, sight glass, hoses); SDS sections 7 and 10 for each substance; Chemical resistance chart or manufacturer's compatibility confirmation",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "A-04",
            "regulationRefs": [
              "17.43(1)(a)",
              "17.43(1)(b)",
              "17.43(2)"
            ],
            "regulationRaw": "r 17.43(1)(a); r 17.43(1)(b); r 17.43(2)",
            "guidanceUrl": null,
            "action": "[All process containers] Only if the container holds a class 2.1.1, 3.1A, 3.1B or 3.1C substance. The process container, its associated equipment, and any structure supporting them must be made from fire-resistant material. Verify: Check shell, associated equipment (e.g. pumps, filters, level gauges) and supports. Plastic or GRP vessels, plastic sight tubes, and timber or unprotected light-gauge supports are non-compliant.",
            "records": "Material specification for container, equipment and supports; Photographs of container, equipment and supporting structure; Fire-protection rating of supports (if coated)",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "A-05",
            "regulationRefs": [
              "17.97(1)(a)",
              "17.97(1)(c)",
              "17.97(1)(e)",
              "17.97(1)(f)"
            ],
            "regulationRaw": "r 17.97(1)(a); r 17.97(1)(c); r 17.97(1)(e); r 17.97(1)(f)",
            "guidanceUrl": null,
            "action": "[All process containers] The certificate must carry an identifier linking the container to it, the certified capacity, the design code/standard/SWI, and the year of manufacture — so these must be established at the assessment. Verify: Confirm a durable identifier on or at the container that matches the asset register. Record capacity, design code and year of manufacture from the nameplate or records. Where unknown, record \"unknown — estimated\" with the basis of the estimate.",
            "records": "Nameplate photograph; Identifier tag photograph; Asset register entry; Basis of any estimate (e.g. invoices, site history)",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 4,
        "number": "A2",
        "title": "PART A — REQUIREMENTS FOR ALL PROCESS CONTAINERS — Level indication, filling and overflow",
        "items": [
          {
            "ordinal": 1,
            "number": "A-06",
            "regulationRefs": [
              "17.44(1)"
            ],
            "regulationRaw": "r 17.44(1)",
            "guidanceUrl": null,
            "action": "[All process containers] Only if the container or its equipment has a liquid level indicator. A liquid level indicator that is part of the process container or its equipment must be designed, constructed and installed to resist the heat and impact it may be subjected to in any reasonably foreseeable operating condition. Verify: Identify the indicator type. Check it is rated for process temperature, guarded where it could be struck, and undamaged.",
            "records": "Indicator make/model and rating; Photograph showing guarding and condition",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "A-07",
            "regulationRefs": [
              "17.44(2)(a)",
              "17.44(2)(b)"
            ],
            "regulationRaw": "r 17.44(2)(a); r 17.44(2)(b)",
            "guidanceUrl": null,
            "action": "[All process containers] Only if the level indicator is a sight glass. If the container is in a secondary containment system, the sight glass must be located within that system; otherwise the sight glass must be installed so that it can be isolated from the container. Verify: If bunded: confirm the sight glass is inside the bund. If not bunded: confirm isolation valves top and bottom, operable, and closed when not reading if that is the site rule.",
            "records": "Photograph of sight glass with isolation valves; Photograph showing sight glass position relative to the bund",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "A-08",
            "regulationRefs": [
              "17.45(1)"
            ],
            "regulationRaw": "r 17.45(1)",
            "guidanceUrl": null,
            "action": "[All process containers] Only for open process containers. An open process container must not be filled to a level less than 150 mm from the top of the container. Verify: Measure freeboard at normal working level. Check there is a marked maximum level and a fill control (metered batch, high-level switch, procedure) that keeps 150 mm freeboard including displacement from parts or product dipped in.",
            "records": "Photograph of maximum fill mark / measured freeboard; Filling or batch procedure; High-level alarm test record (if fitted)",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "A-09",
            "regulationRefs": [
              "17.46(1)(a)",
              "17.46(1)(b)",
              "17.46(2)"
            ],
            "regulationRaw": "r 17.46(1)(a); r 17.46(1)(b); r 17.46(2)",
            "guidanceUrl": null,
            "action": "[All process containers] Only for open process containers with substance surface area exposed to air of more than 1 m², or capacity of more than 750 L. An open process container whose exposed surface area is more than 1 m², or whose capacity is more than 750 L, must have an overflow provision that discharges overflow into a safe location. Verify: Confirm the overflow exists, is unobstructed, sized for the fill rate, and discharges to a safe location (secondary containment, sump or process drain) — not to stormwater, near ignition sources, or where incompatible substances could mix.",
            "records": "Drawing or photograph of overflow and discharge point; Statement of where overflow goes and why it is safe",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 5,
        "number": "A3",
        "title": "PART A — REQUIREMENTS FOR ALL PROCESS CONTAINERS — Pipework, fittings and equipment",
        "items": [
          {
            "ordinal": 1,
            "number": "A-10",
            "regulationRefs": [
              "17.72(1)",
              "17.72(2)"
            ],
            "regulationRaw": "r 17.72(1); r 17.72(2)",
            "guidanceUrl": null,
            "action": "[All process containers] Pipework in the system (not under the Pipelines Regulations 1999 or the Gas (Safety and Measurement) Regulations 2010) must be designed, constructed, installed, operated, inspected, tested and maintained to be suitable for all reasonably foreseeable working pressures, temperatures and structural stresses. Verify: Check pipe material, rating/schedule and joints against operating conditions. Check supports, flexibility for thermal movement and vibration, and protection from impact. Look for leaks and corrosion.",
            "records": "Piping specification (material, rating, schedule); P&ID / isometrics; Photographs of supports and joints; Pressure/leak test record",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "A-11",
            "regulationRefs": [
              "17.72(3)(c)"
            ],
            "regulationRaw": "r 17.72(3)(c)",
            "guidanceUrl": null,
            "action": "[All process containers] Process pipelines (pipework connected to the process container and used to transfer the substance in or out, including fuel and lubricating lines) must be designed, constructed and installed to ASME B31.3:2016, ASME B31.4:2016, AS 2885.1-2012, PECPR as if pressure piping, or a relevant SWI. Verify: Identify which standard the process pipelines were built to and check fabrication and test records support it.",
            "records": "Design standard statement for process pipelines; Weld / fabrication records; Hydrostatic or pressure test certificate",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "A-12",
            "regulationRefs": [
              "17.72(3)(d)"
            ],
            "regulationRaw": "r 17.72(3)(d)",
            "guidanceUrl": null,
            "action": "[All process containers] Process pipelines must be operated, inspected, tested and maintained to API 570:2016, AS 2885.3-2012, PECPR as if pressure piping, or a relevant SWI. Verify: Check there is an inspection and test plan for process pipelines, that it follows one of those routes, and that the inspections are up to date.",
            "records": "Piping inspection and test plan; Latest inspection report / thickness readings; Leak check records",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "A-13",
            "regulationRefs": [
              "17.72(3)(a)",
              "17.72(3)(b)"
            ],
            "regulationRaw": "r 17.72(3)(a); r 17.72(3)(b)",
            "guidanceUrl": null,
            "action": "[All process containers] Only if the system includes transfer lines. Transfer lines must be designed, constructed and installed to ASME B31.4:2016, AS 2885.1-2012, PECPR as if pressure piping, UPSS sections 13–14 or UL 971 (underground petroleum), or a relevant SWI; and operated, inspected, tested and maintained to AS 2885.3-2012, PECPR, UPSS section 14, or a relevant SWI. Verify: Identify transfer lines inside the boundary and check design and in-service regime as for process pipelines.",
            "records": "Transfer line design standard statement; Transfer line inspection and test records",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "A-14",
            "regulationRefs": [
              "17.72(4)",
              "17.91(6)"
            ],
            "regulationRaw": "r 17.72(4); r 17.91(6)",
            "guidanceUrl": null,
            "action": "[All process containers] Only if pipework is subject to PECPR 1999. Pipework required to comply with PECPR need not meet r 17.72(3), except transfer lines (operated and maintained under r 17.72(3)(b), and UPSS for underground petroleum). Pipework with a current PECPR certificate of inspection is taken to meet the pipework design and in-service requirements of r 17.91(2)(i). Verify: Sight the current certificate of inspection, check it covers this pipework and has not expired.",
            "records": "Current PECPR certificate of inspection (number, scope, expiry)",
            "evidenceRequired": true
          },
          {
            "ordinal": 6,
            "number": "A-15",
            "regulationRefs": [
              "17.87(1)"
            ],
            "regulationRaw": "r 17.87(1)",
            "guidanceUrl": null,
            "action": "[All process containers] All equipment forming part of the system (e.g. pumps, agitators, heaters/coolers, vent condensers, valves, instruments) must be repaired, inspected, tested and maintained so it continues to comply with the requirements it was designed, constructed and installed to. Verify: Check the maintenance schedule covers the equipment in the boundary and that recent work orders and calibrations are complete.",
            "records": "Maintenance schedule; Recent work orders; Instrument calibration / alarm function test records",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 6,
        "number": "A4",
        "title": "PART A — REQUIREMENTS FOR ALL PROCESS CONTAINERS — Secondary containment",
        "items": [
          {
            "ordinal": 1,
            "number": "A-16",
            "regulationRefs": [
              "17.99(1)",
              "17.99(2)",
              "17.99(5)",
              "17.99(6)"
            ],
            "regulationRaw": "r 17.99(1); r 17.99(2); r 17.99(5); r 17.99(6)",
            "guidanceUrl": null,
            "action": "[All process containers] A place where stationary container systems are located and pooling substances are present above the quantities in Schedule 9 table 9, Schedule 10 table 5, Schedule 11 table 7 or the Schedule 16 table must have a secondary containment system. Substance in pipework is not counted. Listed exceptions apply (ports ≤ 72 h, small fuel quantities, farms). Verify: Total the pooling substances at the place by class against the relevant schedule threshold. Record whether secondary containment is required and whether an exception applies.",
            "records": "Inventory of pooling substances at the place; Threshold calculation against the schedule table",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "A-17",
            "regulationRefs": [
              "17.100(1)",
              "17.100(2)",
              "17.100(3)"
            ],
            "regulationRaw": "r 17.100(1); r 17.100(2); r 17.100(3)",
            "guidanceUrl": null,
            "action": "[All process containers] Only where secondary containment is required and the containers are above ground. Where one or more above-ground stationary containers is at least 250 L, the secondary containment capacity must be at least 110 % of the largest container. Containers connected so that leakage from one empties another count as one container of their combined capacity. A lower capacity applies only with WorkSafe approval or under a relevant SWI. Verify: Measure the bund and calculate net capacity (deduct plinths, equipment and other containers below the bund wall height). Compare with 110 % of the largest (or combined connected) container.",
            "records": "Bund dimension survey and capacity calculation; WorkSafe reduced-capacity approval (if relied on); Photographs of bund walls and floor",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "A-18",
            "regulationRefs": [
              "17.101(1)"
            ],
            "regulationRaw": "r 17.101(1)",
            "guidanceUrl": null,
            "action": "[All process containers] Only for below-ground process containers. Where pooling substances are held in below-ground stationary containers, the secondary containment system must have a capacity at least equal to the total pooling potential. Verify: Identify the form of secondary containment (double wall, liner, pit) and confirm its capacity against the total pooling potential. Check interstitial / leak monitoring is in place.",
            "records": "Secondary containment design details; Capacity calculation; Leak / interstitial monitoring records",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "A-19",
            "regulationRefs": [
              "17.99(4)(a)",
              "17.99(4)(c)",
              "17.99(4)(d)"
            ],
            "regulationRaw": "r 17.99(4)(a); r 17.99(4)(c); r 17.99(4)(d)",
            "guidanceUrl": null,
            "action": "[All process containers] Only where secondary containment is required. Controls for the secondary containment system must exclude ignition energy for flammable substances and organic peroxides, prevent people being directly exposed to corrosive or toxic substances, and prevent retained substances being contaminated by incompatible substances or materials. Verify: Check for ignition sources in the bund, the bund drain is closed/locked, rainwater is managed, incompatible substances are not sharing the bund, and access to corrosive/toxic spill areas is controlled.",
            "records": "Photographs of bund interior and drain valve; Bund drainage procedure / log; Incompatibility check of substances sharing the bund",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 7,
        "number": "A5",
        "title": "PART A — REQUIREMENTS FOR ALL PROCESS CONTAINERS — Labelling",
        "items": [
          {
            "ordinal": 1,
            "number": "A-20",
            "regulationRefs": [
              "2.4(1)(a)",
              "2.4(1)(b)",
              "2.4(1)(c)"
            ],
            "regulationRaw": "r 2.4(1)(a); r 2.4(1)(b); r 2.4(1)(c)",
            "guidanceUrl": null,
            "action": "[All process containers] On or near a process container with a hazardous substance inside it there must be a label with the product or chemical name, a hazard pictogram and hazard statement consistent with the correct classification, and — for explosive, flammable or oxidising substances or organic peroxides — the steps to prevent unintended explosion, ignition, combustion, acceleration of a fire or thermal decomposition. Verify: Read the label against the current SDS classification. Check it is legible, durable, and on or near the container where people working at it can see it.",
            "records": "Photograph of label in position; SDS section 2 for comparison",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 8,
        "number": "A6",
        "title": "PART A — REQUIREMENTS FOR ALL PROCESS CONTAINERS — Maintenance, repair, change and records",
        "items": [
          {
            "ordinal": 1,
            "number": "A-21",
            "regulationRefs": [
              "17.88(1)"
            ],
            "regulationRaw": "r 17.88(1)",
            "guidanceUrl": null,
            "action": "[All process containers] The process container must be repaired, altered, maintained, inspected and tested so it continues to comply with the Part 17 requirements it was designed, constructed and installed to. Verify: Check there is an inspection and test regime for the container (external and internal inspection, thickness measurement, lining inspection, as the design and service need), that inspections are current, and findings were closed out.",
            "records": "Container inspection and test plan; Last inspection report; Thickness (UT) survey or NDT results; Repair records with sign-off",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "A-22",
            "regulationRefs": [
              "17.2",
              "17.88(1)"
            ],
            "regulationRaw": "r 17.2; r 17.88(1)",
            "guidanceUrl": null,
            "action": "[All process containers] Repairs restore the container to its design specification; alterations (changes to design, dimensions, configuration, location, or reassembly after dismantling) change the system. Both must be carried out so the container still complies with Part 17. Verify: Review repairs and alterations since the last certificate (or since installation). Classify each as maintenance, minor repair/alteration, or repair/alteration. Check the major ones were engineered and inspected.",
            "records": "Repair and alteration register / MOC records; Engineering sign-off for repairs and alterations",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "A-23",
            "regulationRefs": [
              "17.89(a)",
              "17.89(b)"
            ],
            "regulationRaw": "r 17.89(a); r 17.89(b)",
            "guidanceUrl": null,
            "action": "[All process containers] Only where a previous compliance certificate exists. A certificate for a system including a process container becomes invalid if the container is repaired (except minor repairs), altered (except minor alterations), replaced or relocated, or if there is a change of service — a different substance from that designed or certified for, or a different pressure or temperature. Verify: Compare the substances, pressures and temperatures now with those on the previous certificate, and check for relocation or replacement. If any trigger has occurred, treat this as a new certification of the whole container.",
            "records": "Previous compliance certificate; Current substance list and operating conditions; Maintenance and MOC history since the previous certificate",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "A-24",
            "regulationRefs": [
              "17.80(1)",
              "17.80(2)",
              "17.80(3)",
              "17.81(1)"
            ],
            "regulationRaw": "r 17.80(1); r 17.80(2); r 17.80(3); r 17.81(1)",
            "guidanceUrl": null,
            "action": "[All process containers] A workplace plan showing the system's position relative to the legal boundary (where a separation distance reaches within 5 m of it), buildings, other stationary tanks, package and gas cylinder storage areas, secondary containment, fire-fighting equipment, and class 2.1.1/3.1 transfer points; and records describing how the system complies with Part 17 — both kept up to date after modification, repair or relocation, and readily available for inspection. Verify: Sight the plan and the compliance records on site. Check the plan's revision against what you see, and that it was updated after the last change.",
            "records": "Site plan (dated, revision number); System compliance records file; Where the records are kept on site",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 9,
        "number": "A7",
        "title": "PART A — REQUIREMENTS FOR ALL PROCESS CONTAINERS — Related site controls — cross-check against the location (WKS-17) check sheet",
        "items": [
          {
            "ordinal": 1,
            "number": "A-25",
            "regulationRefs": [
              "10.6(1)",
              "10.8"
            ],
            "regulationRaw": "r 10.6(1); r 10.8",
            "guidanceUrl": null,
            "action": "[All process containers] Only for class 2.1.1A, 2.1.1B, 2.1.2A, 3.1A, 3.1B or 3.1C substances. A hazardous area must be established at the place in accordance with AS/NZS 60079.10.1:2022 (IEC 60079.10.1:2022), including AS/NZS IEC 60079.10.1:2022 Sup 1:2022, or, where Schedule 1 clause 56 of the Regulations applies, AS/NZS 60079.10.1:2009 (where the standard's threshold is met) or a relevant SWI, and the likelihood of unintended ignition must be reduced. Verify: Cross-check that the hazardous area classification covers the process container (open surfaces, vents, overflow, sample points) and that equipment in the zones is rated. Assessed in full on the location check sheet.",
            "records": "Hazardous area classification drawing; Equipment protection level (EPL) records for equipment in the zones",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "A-26",
            "regulationRefs": [
              "2.11",
              "3.1",
              "5.7"
            ],
            "regulationRaw": "r 2.11; r 3.1; r 5.7",
            "guidanceUrl": null,
            "action": "[All process containers] Safety data sheets must be available, the substances in the process container must be on the hazardous substances inventory, and the emergency response plan must cover a loss of containment from the process container where one is required. Verify: Cross-check the three documents name the substances and the container. Assessed in full on the location check sheet.",
            "records": "Inventory extract; SDS for each substance; Emergency response plan section covering the container",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "A-27",
            "regulationRefs": [
              "10.34",
              "13.38"
            ],
            "regulationRaw": "r 10.34; r 13.38",
            "guidanceUrl": null,
            "action": "[All process containers] Where the quantities at the place trigger it, the hazardous substance location containing the process container must hold a current location compliance certificate. Verify: Sight the location certificate (or confirm it is being assessed) and check the process container's substances and quantities are within it.",
            "records": "Current location compliance certificate (number, expiry)",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 10,
        "number": "B1",
        "title": "PART B — ADDITIONAL REQUIREMENTS FOR PRE-2006 (EXISTING) SYSTEMS — Existing status and compliance pathway",
        "items": [
          {
            "ordinal": 1,
            "number": "B-01",
            "regulationRefs": [
              "Sch 1 cl 42(5)(a)",
              "Sch 1 cl 42(5)(b)",
              "Sch 1 cl 50(3)"
            ],
            "regulationRaw": "Sch 1 cl 42(5)(a); Sch 1 cl 42(5)(b); Sch 1 cl 50(3)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] An existing system is one to which Part 17 applies that was being used to contain a hazardous substance immediately before 1 July 2006 and has been used for the same purpose since — or was being constructed to contain a hazardous substance in accordance with its design immediately before 1 July 2006 and has since been used for the purpose it was designed for. Verify: Establish the date with documents, not recollection. If the purpose has changed since 2006 (different substance or duty), the system is not \"existing\" — assess under Part A alone.",
            "records": "Dangerous Goods licence, HSNO test certificate or approved handler records pre-2006; Commissioning records or purchase invoices; Dated photographs or site plans; PCBU's signed statement of history where documents are missing",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "B-02",
            "regulationRefs": [
              "Sch 1 cl 42(1)(a)",
              "Sch 1 cl 42(1)(b)",
              "Sch 1 cl 42(1)(c)"
            ],
            "regulationRaw": "Sch 1 cl 42(1)(a); Sch 1 cl 42(1)(b); Sch 1 cl 42(1)(c)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] The PCBU must comply with one of: (a) a compliance plan approved by WorkSafe (or continued from the 2004 Transfer Notice), plus Part 17 for everything the plan does not cover, plus subparts 16 and 17 for any repair, alteration or maintenance; or (b) Part 17 in full; or (c) the requirements of a relevant safe work instrument. Verify: Record which pathway the PCBU relies on. If (b), Part A is the whole assessment. If (a), complete B-03. If (c), complete B-07 to B-12.",
            "records": "PCBU's statement of the pathway relied on; Compliance plan and WorkSafe approval letter (pathway a)",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "B-03",
            "regulationRefs": [
              "Sch 1 cl 42(1)(a)(ii)",
              "Sch 1 cl 42(3)",
              "Sch 1 cl 44(4)",
              "Sch 1 cl 44(5)"
            ],
            "regulationRaw": "Sch 1 cl 42(1)(a)(ii); Sch 1 cl 42(3); Sch 1 cl 44(4); Sch 1 cl 44(5)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only where the PCBU relies on a compliance plan. The compliance plan must be in force (a plan continued from the 2004 Transfer Notice lasts only for the balance of its approved period; amendments must be agreed with WorkSafe). Contravening the plan is an offence. Part 17 provisions the plan does not cover still apply. Verify: Check the plan's approval, any agreed amendments, and its end date. Check each action has been completed by its due date. Mark Part A items the plan covers as \"covered by plan\" and assess the rest normally.",
            "records": "Approved compliance plan and WorkSafe approval / amendment letters; Evidence each plan action is complete by its date; Plan expiry date",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "B-04",
            "regulationRefs": [
              "Sch 1 cl 43(1)",
              "Sch 1 cl 43(2)(a)",
              "Sch 1 cl 43(2)(b)",
              "Sch 1 cl 43(3)"
            ],
            "regulationRaw": "Sch 1 cl 43(1); Sch 1 cl 43(2)(a); Sch 1 cl 43(2)(b); Sch 1 cl 43(3)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only where the system does not comply with Part 17 and has no plan. The PCBU must engage a compliance certifier to assess and report on the extent the system complies with Part 17. If it does not comply, the PCBU must give WorkSafe a compliance plan setting out the certifier's view of how far the system has been maintained and repaired to its construction standard, and how and when the system or its procedures will be altered to comply with that standard, Part 17, or variations — in WorkSafe's form, with the fee. Verify: Where this assessment is that report, say so on the report and list each Part A non-compliance as a plan item with a proposed method and date. A certificate cannot issue until the plan is approved (B-05).",
            "records": "This assessment report, marked as the clause 43 report; Draft compliance plan prepared by the PCBU; WorkSafe acknowledgement of the plan",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "B-05",
            "regulationRefs": [
              "Sch 1 cl 45(a)",
              "Sch 1 cl 45(b)"
            ],
            "regulationRaw": "Sch 1 cl 45(a); Sch 1 cl 45(b)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] A certificate under r 17.91 may be issued for an existing system only if a compliance plan has been approved or continued, or the PCBU has complied with the requirements in a safe work instrument approved for the clause 42 pathway (or the system complies with Part 17 in full). Note: clause 45(b) refers to clause 42(1)(b) — the SWI pathway is clause 42(1)(c); record the pathway actually relied on. Verify: Gate: do not issue unless one of the three bases is evidenced. Record which.",
            "records": "Approved plan, or SWI-17 compliance evidence (B-07 to B-12), or a fully compliant Part A",
            "evidenceRequired": true
          },
          {
            "ordinal": 6,
            "number": "B-06",
            "regulationRefs": [
              "Sch 1 cl 42(1)(a)(iii)"
            ],
            "regulationRaw": "Sch 1 cl 42(1)(a)(iii)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Whatever the plan says, any repair, alteration or maintenance performed on an existing system must comply with subparts 16 (repairs, alterations, maintenance) and 17 (compliance certification) of Part 17. Verify: Check repairs and alterations since 1 July 2006 against Part A items A-21 to A-23. These cannot be excused by a plan.",
            "records": "Repair and alteration records since 2006; Inspection / engineering sign-off for each",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 11,
        "number": "B2",
        "title": "PART B — ADDITIONAL REQUIREMENTS FOR PRE-2006 (EXISTING) SYSTEMS — Pre-2006 safe work instrument (SWI-17)",
        "items": [
          {
            "ordinal": 1,
            "number": "B-07",
            "regulationRefs": [
              "SWI-17 cl 5(1)(a)",
              "SWI-17 cl 5(1)(b)",
              "SWI-17 cl 5(3)"
            ],
            "regulationRaw": "SWI-17 cl 5(1)(a); SWI-17 cl 5(1)(b); SWI-17 cl 5(3)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] SWI-17 applies only to an existing system that held (or was built for) a class 3.1, 6 or 8 hazardous liquid before 1 July 2006 AND has a stationary tank of more than 250 L and not more than 60,000 L (or one of the service-tank / engine / burner-fuel configurations in cl 5(1)(b)(ii)–(iii)). It does not apply to matters covered by an approved compliance plan. Verify: Check the system includes a qualifying stationary tank. A system of process containers only (no stationary tank) is outside SWI-17 — it must rely on a compliance plan or full Part 17 (B-02). Also outside: substances other than class 3.1, 6 or 8 liquids, and tanks over 60,000 L.",
            "records": "System element list with each tank's capacity; Substance classes (SDS section 2); Compliance plan scope (to exclude covered matters)",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "B-08",
            "regulationRefs": [
              "SWI-17 cl 6(1)"
            ],
            "regulationRaw": "SWI-17 cl 6(1)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only where SWI-17 applies (B-07). Under SWI-17 the PCBU must still comply with the listed regulations, which include r 17.3, 17.4, 17.72, 17.73, 17.75, 17.80, 17.81, 17.87, 17.90 and 17.102(2). The list does not include the process container rules r 17.43–17.46, 17.88 or 17.89. Verify: Assess the listed regulations through the matching Part A items (A-01 to A-03, A-10 to A-15, A-24). Assess A-04 and A-06 to A-09, A-21 and A-23 as well and record in Observations that SWI-17 cl 6(1) does not list them (see Assumptions B3).",
            "records": "Part A results for the listed regulations; Observation recording the cl 6(1) gap for process container items",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "B-09",
            "regulationRefs": [
              "SWI-17 cl 6(2)(a)",
              "SWI-17 cl 6(2)(b)"
            ],
            "regulationRaw": "SWI-17 cl 6(2)(a); SWI-17 cl 6(2)(b)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only where SWI-17 applies (B-07). The PCBU may comply with Part 17 instead of SWI-17, either wholly or provision by provision. Verify: Record any election to use Part 17 instead of an SWI-17 provision, so each requirement is assessed against the instrument the PCBU actually relies on.",
            "records": "PCBU's written election (where made)",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "B-10",
            "regulationRefs": [
              "SWI-17 Sch 2 cl 1(1)(a)",
              "SWI-17 Sch 2 cl 1(1)(b)",
              "SWI-17 Sch 2 cl 1(2)"
            ],
            "regulationRaw": "SWI-17 Sch 2 cl 1(1)(a); SWI-17 Sch 2 cl 1(1)(b); SWI-17 Sch 2 cl 1(2)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only where the process container sits in the compound of an SWI-17 tank. An SWI-17 compound must be chemically resistant to the stored substance, must not be steel where the tank holds class 3.1A, 3.1B or 3.1C, and may be occupied only by stationary tanks and associated settling and measuring containers, piping, valves and other equipment necessary for using the tanks. Verify: Decide whether the process container is an associated settling or measuring container or equipment necessary for the tanks. If it is an unrelated process vessel, record a non-compliance against the compound.",
            "records": "Photograph of compound interior; Description of the process container's function relative to the tank; Compound construction material",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "B-11",
            "regulationRefs": [
              "SWI-17 Sch 2 cl 2",
              "SWI-17 Sch 2 cl 3(1)",
              "SWI-17 Sch 2 cl 3(2)",
              "SWI-17 Sch 2 cl 3(3)"
            ],
            "regulationRaw": "SWI-17 Sch 2 cl 2; SWI-17 Sch 2 cl 3(1); SWI-17 Sch 2 cl 3(2); SWI-17 Sch 2 cl 3(3)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only where the process container sits in the compound of an SWI-17 tank. Equipment inside the compound (including any process container) is taken into account in the compound's capacity. The compound must be able to be drained of water; a drainage pipe must have a screw-in bung or a lockable valve kept closed except when draining; drainage lines must have a flammable liquid trap inside the compound where reasonably practicable. Verify: Deduct the process container's displacement in the compound capacity calculation. Check the drain bung/valve is closed and locked and the trap is present.",
            "records": "Compound capacity calculation showing deductions; Photograph of drain bung or locked valve; Photograph of flammable liquid trap",
            "evidenceRequired": true
          },
          {
            "ordinal": 6,
            "number": "B-12",
            "regulationRefs": [
              "SWI-17 cl 10(1)",
              "SWI-17 cl 10(3)",
              "SWI-17 cl 23(1)"
            ],
            "regulationRaw": "SWI-17 cl 10(1); SWI-17 cl 10(3); SWI-17 cl 23(1)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only where the process container sits in the compound of an SWI-17 tank. The compound capacity required by SWI-17 for the tank type applies to the shared compound — for example at least 100 % of the largest tank for single-skin and class 6/8 tanks (50 % for an approved class 3.1D compound), at least 110 % after major works — with regular visual inspections of the compound. Verify: Apply the capacity rule for the tank type in the compound (cl 10, 13, 16, 20 or 23) and confirm visual inspections of the compound are carried out and recorded.",
            "records": "Compound capacity calculation against the SWI-17 rule for the tank type; Visual inspection log",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 12,
        "number": "B3",
        "title": "PART B — ADDITIONAL REQUIREMENTS FOR PRE-2006 (EXISTING) SYSTEMS — Legacy approvals, secondary containment and condition",
        "items": [
          {
            "ordinal": 1,
            "number": "B-13",
            "regulationRefs": [
              "Sch 1 cl 41(1)",
              "Sch 1 cl 41(3)",
              "Sch 1 cl 46(a)"
            ],
            "regulationRaw": "Sch 1 cl 41(1); Sch 1 cl 41(3); Sch 1 cl 46(a)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only where an HSNO-era certificate is relied on. HSNO-era design certifications, fabricator certifications and test certificates for stationary container systems continue only for the balance of the period they were given for, with their conditions carried over. Verify: Sight each legacy certificate. Check it is still within its period and its conditions are met. Once expired it is no evidence of compliance.",
            "records": "Legacy test / design certificate with issue and expiry dates; Conditions and evidence they are met",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "B-14",
            "regulationRefs": [
              "Sch 1 cl 50(1)",
              "Sch 1 cl 50(2)",
              "Sch 1 cl 47(a)"
            ],
            "regulationRaw": "Sch 1 cl 50(1); Sch 1 cl 50(2); Sch 1 cl 47(a)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] Only for existing secondary containment. Existing secondary containment for an existing process container that complies with an approved compliance plan need not comply with subpart 18 (r 17.99–17.104) while the plan is in force. A pre-2006 approval of reduced bund capacity continues only for the balance of its period. Verify: If relied on, mark A-16 to A-19 \"covered by plan\" and check compliance with the plan's bund terms and dates instead.",
            "records": "Compliance plan bund provisions and expiry; Reduced-capacity approval and expiry (if any)",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "B-15",
            "regulationRefs": [
              "17.4(1)",
              "17.88(1)",
              "17.97(1)(e)",
              "17.97(1)(f)"
            ],
            "regulationRaw": "r 17.4(1); r 17.88(1); r 17.97(1)(e); r 17.97(1)(f)",
            "guidanceUrl": null,
            "action": "[Pre-2006 only] An old container must still contain its substance without leakage and be maintained to its design. Where design data is lost, the certificate still needs a design code and year of manufacture — recorded as \"unknown — estimated\" with the basis. Verify: Establish fitness for service by inspection: thickness survey against minimum required thickness, lining and coating condition, corrosion under insulation, support and anchorage condition. Record the estimate basis for missing design data.",
            "records": "Ultrasonic thickness survey with minimum thickness basis; Internal/external inspection report; Engineer's fitness-for-service statement (where data is missing); Basis of estimated year and design code",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 13,
        "number": "C1",
        "title": "PART C — CERTIFICATION OUTCOME (CERTIFIER) — Decision",
        "items": [
          {
            "ordinal": 1,
            "number": "C-01",
            "regulationRefs": [
              "17.91(2)(a)(i)",
              "17.91(2)(e)",
              "17.91(2)(i)",
              "17.91(2)(k)",
              "17.91(2)(l)"
            ],
            "regulationRaw": "r 17.91(2)(a)(i); r 17.91(2)(e); r 17.91(2)(i); r 17.91(2)(k); r 17.91(2)(l)",
            "guidanceUrl": null,
            "action": "[All process containers] A certificate may issue only if the system is suitable for service with the named substances without leakage for all reasonably foreseeable pressures, temperatures, stresses and loadings; built of compatible materials; the process container complies with subpart 8; the pipework meets design, construction, installation, operation, inspection, testing and maintenance requirements; the r 17.80 records are available; and repairs and alterations comply with subpart 16. Verify: Roll up Parts A and B: every applicable item C, or N/A with reason. Any NC or NV blocks issue (see C-02).",
            "records": "Completed Parts A and B; Corrective actions register closed out",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "C-02",
            "regulationRefs": [
              "6.23(1)",
              "6.23(2)",
              "6.23(3)(a)",
              "6.24(1)"
            ],
            "regulationRaw": "r 6.23(1); r 6.23(2); r 6.23(3)(a); r 6.24(1)",
            "guidanceUrl": null,
            "action": "[All process containers] If a requirement is not met the certifier must refuse, notify the applicant in writing with reasons, and notify WorkSafe — unless satisfied any potential adverse effect has been satisfactorily avoided. Conditional certificates are available only for hazardous substance locations, not for stationary container systems. Verify: Record the decision: issue, or refuse with reasons. If issuing despite an unmet requirement under r 6.23(3)(a), record why the adverse effect is avoided.",
            "records": "Decision record; Refusal letter to applicant and notice to WorkSafe (if refused)",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 14,
        "number": "C2",
        "title": "PART C — CERTIFICATION OUTCOME (CERTIFIER) — Certificate, validity and notification",
        "items": [
          {
            "ordinal": 1,
            "number": "C-03",
            "regulationRefs": [
              "17.92(1)(c)",
              "17.92(1)(ca)",
              "17.92(1)(d)",
              "SWI-18 Sch Pt 2",
              "SWI-18 cl 6(2)(a)",
              "SWI-18 cl 8"
            ],
            "regulationRaw": "r 17.92(1)(c); r 17.92(1)(ca); r 17.92(1)(d); SWI-18 Sch Pt 2; SWI-18 cl 6(2)(a); SWI-18 cl 8",
            "guidanceUrl": null,
            "action": "[All process containers] Validity (SWI-18 Schedule Part 2 under r 17.92(1)(ca)): below-ground process containers — 5 years with secondary containment monitored at least annually, otherwise 1 year; above-ground process containers no greater than 5,000 L — 5 years in a secondary containment system, 1 year if not; movable above-ground process containers — 3 years. Based on a PECPR certificate of inspection — that certificate's period. Otherwise 1 year. Several containers in one system — the shortest period applies; the certifier may apply 1 year instead. Verify: Select the row that fits, record it, and apply the shortest period across the containers in the system. Above-ground fixed containers over 5,000 L have no SWI-18 row — 1 year unless based on a PECPR certificate of inspection.",
            "records": "Validity basis recorded on the certificate worksheet",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "C-04",
            "regulationRefs": [
              "17.97(1)"
            ],
            "regulationRaw": "r 17.97(1)",
            "guidanceUrl": null,
            "action": "[All process containers] The certificate must show, for each process container: an identifier, the address/place, certified capacity, substances that may be contained, design code/SWI/standard, year of manufacture, issue date, expiry date, certifier's name and record number. Verify: Check the draft certificate against the list before signing.",
            "records": "Draft certificate checked against r 17.97(1)(a)–(j)",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "C-05",
            "regulationRefs": [
              "17.97(2)",
              "6.22(5)"
            ],
            "regulationRaw": "r 17.97(2); r 6.22(5)",
            "guidanceUrl": null,
            "action": "[All process containers] Within 15 working days after issue: give WorkSafe a copy of the certificate, and enter it in the register of compliance certificates. Verify: Diary the 15-working-day date at issue; record the date each was done.",
            "records": "Date sent to WorkSafe; Register entry date",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "C-06",
            "regulationRefs": [
              "17.98(a)",
              "17.98(b)",
              "17.98(c)"
            ],
            "regulationRaw": "r 17.98(a); r 17.98(b); r 17.98(c)",
            "guidanceUrl": null,
            "action": "[All process containers] Only where more than one certificate is needed at the same place. Where several matters at one place need certificates, they may be examined together; the report must say for each matter whether requirements were met and give details of any failure; one certificate may cover all matters that meet requirements. Verify: If combining (e.g. process container + tank + location), keep a separate result per matter in the report.",
            "records": "Combined report with a result per matter",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "C-07",
            "regulationRefs": [
              "6.23(1)",
              "IPS cl 15(2)(e)",
              "IPS cl 21(1)(e)",
              "IPS cl 21(4)",
              "IPS cl 21(6)(a)"
            ],
            "regulationRaw": "r 6.23(1); IPS cl 15(2)(e); IPS cl 21(1)(e); IPS cl 21(4); IPS cl 21(6)(a)",
            "guidanceUrl": null,
            "action": "[All process containers] The certifier issues only when satisfied, on inquiry, inspection, assessment or examination, that each requirement is met — and the IPS requires a site visit for a stationary container system certificate (cl 15(2)(e)), and records of the item, dates, results, equipment used, how each requirement was verified, reasons for failures, and photo details (taker, date, place) (cl 21(1), (4)), kept at least 5 years after expiry (cl 21(6)). Verify: Confirm the cover sheet carries the visit date, assessor, equipment and that every photograph is logged with taker, date and place. Sign and date the record.",
            "records": "Completed cover sheet; Photo log; Signed and dated check sheet",
            "evidenceRequired": true
          }
        ]
      }
    ]
  },
  {
    "code": "site-plan",
    "title": "Site Plan",
    "psReference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard",
    "classScope": [],
    "revision": 3,
    "status": "draft",
    "sheet": {
      "title": "Site Plan Checklist - Hazardous Substances",
      "evidenceColumnLabel": "Evidence Portfolio",
      "banner": null,
      "columnHeaders": [
        "Item",
        "Regulation",
        "Requirement",
        "Records",
        "Comments"
      ],
      "note": null,
      "declaration": null,
      "documentControl": null,
      "scopeOfAuthorisation": null,
      "reference": "Health and Safety at Work (Hazardous Substances) Regulations 2017 rr 3(3), 10.26(4)(b), 12.8(5)(b), 13.34(5)(b) and 17.80(1)",
      "footer": null,
      "kind": "location",
      "subjectBlockTitle": null,
      "subjectBlock": [],
      "unitBlockTitle": null,
      "unitBlock": null,
      "authorisation": null,
      "certificate": null
    },
    "sheetByClass": {
      "class_6_8": {
        "reference": "Health and Safety at Work (Hazardous Substances) Regulations 2017 rr 3(3) and 13.34(5)(b)"
      },
      "class_2_3": {
        "reference": "Health and Safety at Work (Hazardous Substances) Regulations 2017 rr 3(3) and 10.26(4)(b)"
      },
      "class_5_1": {
        "reference": "Health and Safety at Work (Hazardous Substances) Regulations 2017 rr 3(3) and 12.8(5)(b)"
      },
      "class_3_2_4": {
        "reference": "Health and Safety at Work (Hazardous Substances) Regulations 2017 rr 3(3) and 10.26(4)(b)"
      }
    },
    "sections": [
      {
        "ordinal": 1,
        "number": "1",
        "title": "Common",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRaw": "3(3)",
            "guidanceUrl": null,
            "action": "PCBU name",
            "records": "A copy of the site plan showing the name of the PCBU",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRaw": "3(3)",
            "guidanceUrl": null,
            "action": "Site address",
            "records": "A copy of the site plan showing the address of the site",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRaw": "3(3)",
            "guidanceUrl": null,
            "action": "Date and version number",
            "records": "A copy of the site plan showing its date and version number",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRaw": "3(3)",
            "guidanceUrl": null,
            "action": "Scale",
            "records": "A copy of the site plan showing the scale that enables the plan to meet its purpose, so that a person inspecting it can identify actual distances and other relevant dimensions",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRaw": "3(3)",
            "guidanceUrl": null,
            "action": "North arrow",
            "records": "A copy of the site plan showing a north point accurately orientated",
            "evidenceRequired": true
          },
          {
            "ordinal": 6,
            "number": "6",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRaw": "3(3)",
            "guidanceUrl": null,
            "action": "Legend/key",
            "records": "A copy of the site plan showing a legend or key that defines colours, shaded areas, symbols, abbreviations, etc.",
            "evidenceRequired": true
          },
          {
            "ordinal": 7,
            "number": "7",
            "regulationRefs": [
              "17.80(1)(a)"
            ],
            "regulationRefsByClass": {
              "class_6_8": [
                "13.34(5)(b)"
              ],
              "class_2_3": [
                "10.26(4)(b)"
              ],
              "class_5_1": [
                "12.8(5)(b)"
              ],
              "class_3_2_4": [
                "10.26(4)(b)"
              ]
            },
            "regulationRaw": "17.80, 10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Legal boundary of the site",
            "records": "A copy of the site plan showing the legal boundary of the site, with the dimensions of what is shown in relation to that boundary",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 2,
        "number": "2",
        "title": "Hazardous substance location",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_6_8": [
                "13.34(5)(b)(i)"
              ],
              "class_2_3": [
                "10.26(4)(b)(i)"
              ],
              "class_5_1": [
                "12.8(5)(b)(i)"
              ],
              "class_3_2_4": [
                "10.26(4)(b)(i)"
              ]
            },
            "regulationRaw": "10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Physical position of all hazardous substance locations in relation to the site boundary",
            "records": "A copy of the site plan showing the physical position of every hazardous substance location within the workplace in relation to the legal boundary of the site",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_2_3": [
                "10.26(4)(b)(ii)"
              ],
              "class_3_2_4": [
                "10.26(4)(b)(ii)"
              ],
              "class_6_8": [
                "13.34(5)(b)"
              ],
              "class_5_1": [
                "12.8(5)(b)"
              ]
            },
            "regulationRaw": "10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Hazardous areas delineated in accordance with AS/NZS 60079.10.1:2022 (IEC 60079.10.1:2022), including AS/NZS IEC 60079.10.1:2022 Sup 1:2022 or, where Schedule 1 clause 56 of the Regulations applies, AS/NZS 60079.10.1:2009 (IEC 60079.10.1:2009)",
            "records": "A copy of the site plan showing every hazardous area within the workplace, delineated in accordance with the edition that applies. Clause 56 (inserted by SL 2026/207) applies to a hazardous area for a class 2.1.1A, 2.1.1B, 2.1.2A, 3.1A, 3.1B or 3.1C substance established before 30 July 2029. Where an area relies on the 2009 edition, the site plan or the certifier’s record says so and records when the hazardous area was established",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_2_3": [
                "10.26(4)(b)(ii)"
              ],
              "class_5_1": [
                "12.8(5)(b)(ii)"
              ],
              "class_3_2_4": [
                "10.26(4)(b)(ii)"
              ],
              "class_6_8": [
                "13.34(5)(b)"
              ]
            },
            "regulationRaw": "10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Separation distances/controlled zones",
            "records": "A copy of the site plan showing every controlled zone within the workplace and stating its separation distances, not only its outline",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_6_8": [
                "13.34(5)(b)(ii)"
              ],
              "class_2_3": [
                "10.26(4)(b)"
              ],
              "class_5_1": [
                "12.8(5)(b)"
              ],
              "class_3_2_4": [
                "10.26(4)(b)"
              ]
            },
            "regulationRaw": "10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b)",
            "guidanceUrl": null,
            "action": "(Class 6&8) all distances from the hazardous substance location to protected places, public places, and other hazardous substance locations within the boundary of the workplace",
            "records": "A copy of the site plan stating the distances from the hazardous substance location to protected places, public places, and other hazardous substance locations within the boundary of the workplace",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRefsByClass": {
              "class_6_8": [
                "3(3)",
                "13.34(5)(b)"
              ],
              "class_2_3": [
                "3(3)",
                "10.26(4)(b)"
              ],
              "class_5_1": [
                "3(3)",
                "12.8(5)(b)"
              ],
              "class_3_2_4": [
                "3(3)",
                "10.26(4)(b)"
              ]
            },
            "regulationRaw": "13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Verify that the site plan— (a) is of the relevant place and is specific to that place; and (b) is accurate",
            "records": "A copy of the site plan of the relevant place, checked against the site as found",
            "evidenceRequired": true
          },
          {
            "ordinal": 6,
            "number": "6",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRefsByClass": {
              "class_6_8": [
                "3(3)",
                "13.34(5)(b)"
              ],
              "class_2_3": [
                "3(3)",
                "10.26(4)(b)"
              ],
              "class_5_1": [
                "3(3)",
                "12.8(5)(b)"
              ],
              "class_3_2_4": [
                "3(3)",
                "10.26(4)(b)"
              ]
            },
            "regulationRaw": "13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Verify that the site plan includes, where relevant, elevation drawings",
            "records": "A copy of the site plan, including, where relevant, elevation drawings",
            "evidenceRequired": true
          },
          {
            "ordinal": 7,
            "number": "7",
            "regulationRefs": [
              "3(3)"
            ],
            "regulationRefsByClass": {
              "class_6_8": [
                "3(3)",
                "13.34(5)(b)"
              ],
              "class_2_3": [
                "3(3)",
                "10.26(4)(b)"
              ],
              "class_5_1": [
                "3(3)",
                "12.8(5)(b)"
              ],
              "class_3_2_4": [
                "3(3)",
                "10.26(4)(b)"
              ]
            },
            "regulationRaw": "13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Verify that, if relevant, and the scale and complexity of the workplace so demand, separate drawings are provided to meet the purpose",
            "records": "A copy of the site plan, including, if relevant, and the scale and complexity of the workplace so demand, separate drawings provided to meet the purpose",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 3,
        "number": "3",
        "title": "Stationary container system",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "17.80(1)(a)"
            ],
            "regulationRaw": "r.17.80",
            "guidanceUrl": null,
            "action": "(a) if any separation distance required by these regulations extends to within 5 m of the legal boundary of the workplace, the location of that legal boundary; and",
            "records": "A copy of the plan of the workplace showing the position of the stationary container system in relation to the legal boundary, where any required separation distance extends to within 5 m of it",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "17.80(1)(b)"
            ],
            "regulationRaw": "r.17.80",
            "guidanceUrl": null,
            "action": "(b) every building; and",
            "records": "A copy of the plan of the workplace showing the position of the stationary container system in relation to every building",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "17.80(1)(c)"
            ],
            "regulationRaw": "r.17.80",
            "guidanceUrl": null,
            "action": "(c) every other stationary tank used to store a hazardous substance at the workplace; and",
            "records": "A copy of the plan of the workplace showing the position of the stationary container system in relation to every other stationary tank used to store a hazardous substance at the workplace",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "17.80(1)(d)"
            ],
            "regulationRaw": "r.17.80",
            "guidanceUrl": null,
            "action": "(d) every storage area for packages containing hazardous substances; and",
            "records": "A copy of the plan of the workplace showing the position of the stationary container system in relation to every storage area for packages containing hazardous substances",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "17.80(1)(e)"
            ],
            "regulationRaw": "r.17.80",
            "guidanceUrl": null,
            "action": "(e) every storage area for gas cylinders; and",
            "records": "A copy of the plan of the workplace showing the position of the stationary container system in relation to every storage area for gas cylinders",
            "evidenceRequired": true
          },
          {
            "ordinal": 6,
            "number": "6",
            "regulationRefs": [
              "17.80(1)(f)"
            ],
            "regulationRaw": "r.17.80",
            "guidanceUrl": null,
            "action": "(f) every secondary containment system for any stationary tank that is part of the system; and",
            "records": "A copy of the plan of the workplace showing every secondary containment system for any stationary tank that is part of the stationary container system",
            "evidenceRequired": true
          },
          {
            "ordinal": 7,
            "number": "7",
            "regulationRefs": [
              "17.80(1)(g)"
            ],
            "regulationRaw": "r.17.80",
            "guidanceUrl": null,
            "action": "(g) all fire-fighting equipment and facilities, including firewalls and vapour barriers; and",
            "records": "A copy of the plan of the workplace showing the position of the stationary container system in relation to all fire-fighting equipment and facilities, including firewalls and vapour barriers",
            "evidenceRequired": true
          },
          {
            "ordinal": 8,
            "number": "8",
            "regulationRefs": [
              "17.80(1)(h)"
            ],
            "regulationRaw": "r.17.80",
            "guidanceUrl": null,
            "action": "(h) every transfer point for a class 2.1.1 or class 3.1 substance.",
            "records": "A copy of the plan of the workplace showing the position of the stationary container system in relation to every transfer point for a class 2.1.1 or class 3.1 substance",
            "evidenceRequired": true
          }
        ]
      }
    ]
  },
  {
    "code": "wks17-class-2-and-3-1-substances",
    "title": "Check sheet Location Class 2 and 3.1 substances",
    "psReference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard",
    "classScope": [],
    "revision": 4,
    "status": "draft",
    "sheet": {
      "title": "Check sheet Location Class 2 and 3.1 substances",
      "evidenceColumnLabel": "Evidence Portfolio",
      "banner": "Requirements specific to class 2 and 3.1 substances",
      "columnHeaders": [
        "Item",
        "Regulation",
        "Action",
        "Records",
        "Comments"
      ],
      "note": "NB: Non compliances are in red",
      "declaration": "Declaration: I verify that I have examined the evidence and conducted the compliance audit as per Regulation 10.34 of the Health and Safety at Work (Hazardous Substances) Regulations 2017. All photographs in the report were personally taken by me at the specified site on the date of the report, unless stated otherwise within the report (IPS Clause 21(4)).Please note that this audit utilized an iPad and tape measure, with appropriate personal protective equipment worn on-site (IPS Clause 21(1)(d)). The issuance of a compliance certificate has been validated through inquiry, inspection, assessment, or examination, as detailed in this report (IPS Clause 21(1)(e)). In accordance with r.6.22(2) and IPS Clause 23(1), I affirm that I have assessed and found no conflict of interest or reasonably foreseeable conflict of interest in performing my duties as a compliance certifier/proxy. Site Assessor confirmation (Digital signature) IPS Clause 21(5)",
      "documentControl": {
        "Owner": "BW",
        "Revision": "1",
        "Status": "Current",
        "Date of last revision": "2026-04-25",
        "Frequency of revision": "less than 12 months"
      },
      "scopeOfAuthorisation": {
        "heading": "Scope of Authorisation",
        "text": "Locations where classes 2 or 3.1 substances are present [Regulation 10.34, Health and Safety at Work (Hazardous Substances) Regulations 2017] Conditions:",
        "confirmation": "I can confirm that I have checked that the certification process has been carried within my scope of authorisation. Site Assessor confirmation (Digital signature) IPS Clause 21(5)"
      },
      "reference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard HSW (HS) Regulations of 2017",
      "footer": "Section 2/2",
      "kind": "location",
      "subjectBlockTitle": null,
      "subjectBlock": [],
      "unitBlockTitle": null,
      "unitBlock": null,
      "authorisation": null,
      "certificate": null
    },
    "sections": [
      {
        "ordinal": 1,
        "number": "1",
        "title": "Class 2 and 3.1 substances to be secured",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "10.4(1)"
            ],
            "regulationRaw": "10.4(1)",
            "guidanceUrl": null,
            "action": "Determine whether the substances must be secured Verify that the requirements relating to security are met",
            "records": "A record of the quantities present, as compared to the threshold quantities A record of the means by which the substances are secured",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 2,
        "number": "2",
        "title": "Class 2 and 3.1 substances to be segregated from incompatible substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "10.5"
            ],
            "regulationRaw": "10.5",
            "guidanceUrl": null,
            "action": "Verify that incompatible substances are segregated",
            "records": "A record identifying the incompatible substances and the means of segregation",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 3,
        "number": "3",
        "title": "Hazardous areas for class 2.1.1, 2.1.2, 3.1A, 3.1B, or 3.1.C substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "10.6(1)(a)"
            ],
            "regulationRaw": "10.6(1)(a)",
            "guidanceUrl": null,
            "action": "Verify whether the hazardous area is delineated in accordance with AS/NZS 60079.10.1:2022 (IEC 60079.10.1:2022), including AS/NZS IEC 60079.10.1:2022 Sup 1:2022 or, where Schedule 1 clause 56 of the Regulations applies, AS/NZS 60079.10.1:2009 (IEC 60079.10.1:2009)",
            "records": "A note as to whether the hazardous area is compliant. Clause 56 (inserted by SL 2026/207) applies to a hazardous area for a class 2.1.1A, 2.1.1B, 2.1.2A, 3.1A, 3.1B or 3.1C substance established before 30 July 2029. Where the area relies on the 2009 edition, the note says so and records when the hazardous area was established",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "10.26(4)(b)"
            ],
            "regulationRaw": "10.26(4)(b)",
            "guidanceUrl": null,
            "action": "Verify that— (a) the hazardous substances are not in contact with incompatible substances; and (b) containers of incompatible substances are stored separately",
            "records": "Verify that the hazardous area is delineated, classified, and depicted on a site plan Verify sample elements of the plan to ensure it is correct",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "10.26(4)(c)"
            ],
            "regulationRaw": "10.26(4)(c)",
            "guidanceUrl": null,
            "action": "Verify that the hazardous area is maintained",
            "records": "A reference to the electrical dossier A copy (or date and identifier) of electrical certificate(s) A note or record of representative samples of procedures and/or equipment",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 4,
        "number": "4",
        "title": "Separation of class 2.1.1 permanent gases",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.19(2)"
            ],
            "regulationRaw": "11.19(2)",
            "guidanceUrl": null,
            "action": "Verify that the prescribed separation distance between the vehicle fill points and storage of permanent gas is met",
            "records": "A record that confirms the minimum distance is complied with",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "11.19(3)"
            ],
            "regulationRaw": "11.19(3)",
            "guidanceUrl": null,
            "action": "Verify that the prescribed separation distances are met",
            "records": "A record that confirms the minimum distances are complied with",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "11.19(5)"
            ],
            "regulationRaw": "11.19(5)",
            "guidanceUrl": null,
            "action": "Verify that the prescribed separation distances are met",
            "records": "A record that confirms the minimum distances are complied with",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 5,
        "number": null,
        "title": "Separation of class 2.1.1 liquefiable gases: cylinders",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.2"
            ],
            "regulationRaw": "11.2",
            "guidanceUrl": null,
            "action": "Determine which subclause(s) (if any) of regulation 11.20 apply to the hazardous substance location",
            "records": "A record of the determination and the quantities of class 2.1.1 liquefiable gas present",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "11.20(1)"
            ],
            "regulationRaw": "11.20(1)",
            "guidanceUrl": null,
            "action": "Verify that the separation distances are met",
            "records": "A record of the basis for the verification",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "11.20(2)"
            ],
            "regulationRaw": "11.20(2)",
            "guidanceUrl": null,
            "action": "Verify that if the cylinders contain up to 100 kg, the requirements relating to the proximity of buildings and openings are met",
            "records": "A record of the basis for the verification",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "11.20(3)"
            ],
            "regulationRaw": "11.20(3)",
            "guidanceUrl": null,
            "action": "Verify that the cylinders are not located within 1 m of an opening to a drain",
            "records": "A record of the basis for the verification",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "11.20(4)"
            ],
            "regulationRaw": "11.20(4)",
            "guidanceUrl": null,
            "action": "Verify that if the cylinders contain more than 100 kg and up to 300 kg, the requirements relating to the proximity of buildings and openings are met",
            "records": "A record of the basis of the verification, including the nature of fire-resistant materials, separation distance, and openings",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": "6",
            "regulationRefs": [
              "11.20(5)"
            ],
            "regulationRaw": "11.20(5)",
            "guidanceUrl": null,
            "action": "Verify that if the cylinders contain more than 300 kg and up to 1000 kg, the requirements relating to the proximity of buildings and openings are met and the wall of the building is vapour tight",
            "records": "A record of the basis of the verification, including the nature of the FRR materials, separation distance, and openings",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 6,
        "number": null,
        "title": "Separation of class 2.1.1 liquefiable gases: cylinder filling",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.22(1)"
            ],
            "regulationRaw": "11.22(1)",
            "guidanceUrl": null,
            "action": "Verify that the separation distances are met for the cylinder filling station",
            "records": "A record of the following: (a) the quantity of liquefiable gas at the hazardous substance location: (b) confirmation that the relevant minimum prescribed distance is met: (c) the point on the cylinder filling station that the separation distance is measure from",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 7,
        "number": null,
        "title": "Separation of class 2.1.2 aerosols",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.8",
              "11.23"
            ],
            "regulationRaw": "11.8",
            "guidanceUrl": null,
            "action": "Establish the quantity of aerosols present and confirm the aggregate water capacity exceeds 3,000 L. Determine the nature of any neighbouring property and verify the separation distance. Determine which subclauses apply",
            "records": "A record of the quantities and separation distances",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 8,
        "number": null,
        "title": "Hazardous substance location holding not more than 10,000 L aggregate water capacity",
        "items": [
          {
            "ordinal": 1,
            "number": "2",
            "regulationRefs": [
              "11.24(1)(a)",
              "11.24(1)(b)"
            ],
            "regulationRaw": "11.24(1)(a) 11.24(1)(b)",
            "guidanceUrl": null,
            "action": "Verify the construction details of the room or building including details of the walls, ceiling, doors, and fittings as well as the fire protection",
            "records": "Records of the building layout, building construction, FRR, and building elements including suppliers' tags for doors and windows",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "3",
            "regulationRefs": [
              "11.24(1)(c)",
              "11.24(1)(d)"
            ],
            "regulationRaw": "11.24(1)(c) 11.24(1)(d)",
            "guidanceUrl": null,
            "action": "Verify that the general purpose warehouse used for receiving, storing, and distributing mixed goods (including flammable aerosols)— (a) is not a warehouse for the primary purpose of storing hazardous substances; and (b) is not accessible by the general public; and (c) has the flammable aerosols in the warehouse separated from the rest of the warehouse in accordance with the prescribed requirements and has prescribed fire protection",
            "records": "Records of the building layout, building construction, FRR, and building elements including suppliers' tags for doors and windows",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 9,
        "number": null,
        "title": "Hazardous substance location holding more than 10,000 L but not more than 100,000 L aggregate water capacity of flammable aerosols",
        "items": [
          {
            "ordinal": 1,
            "number": "4",
            "regulationRefs": [
              "11.25(1)(a)",
              "11.25(1)(b)"
            ],
            "regulationRaw": "11.25(1)(a) 11.25(1)(b)",
            "guidanceUrl": null,
            "action": "Verify the construction details and the fire protection of the building or the room",
            "records": "Records of the building layout, building construction, FRR, building details, and fire protection A record of building details is to include a record of tags of the building elements",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "5",
            "regulationRefs": [
              "11.25(1)(c)",
              "11.25(1)(d)"
            ],
            "regulationRaw": "11.25(1)(c) 11.25(1)(d)",
            "guidanceUrl": null,
            "action": "Verify the location that is in a general purpose warehouse for receiving, storing, and distributing mixed goods (including flammable aerosols)— (a) is not a warehouse for the primary purpose of storing hazardous substances; and (b) is not accessible by the general public Verify the construction details and the fire protection of the building or the room",
            "records": "A record confirming that the warehouse is a general purpose warehouse and is not accessible by the public Records of the building layout, building construction, FRR, building details, and fire protection A record of building details is to include a record of tags of the building elements",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "6",
            "regulationRefs": [
              "11.26(a)",
              "11.26(b)"
            ],
            "regulationRaw": "11.26(a) 11.26(b)",
            "guidanceUrl": null,
            "action": "Verify the construction details and the fire protection of the building or the room",
            "records": "A record confirming that the warehouse is a general purpose warehouse and is not accessible by the public Records of the building layout, building construction, FRR,building details, and fire protection A record of building details is to include a record of tags of the building elements",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "7",
            "regulationRefs": [
              "11.26(c)",
              "11.26(d)"
            ],
            "regulationRaw": "11.26(c) 11.26(d)",
            "guidanceUrl": null,
            "action": "Verify that the location— (a) is in a general purpose warehouse used for receiving, storing, and distributing mixed goods (including flammable aerosols); and (b) is not a warehouse for the primary purpose of storing hazardous substances; and (c) is not accessible by the general public Verify the flammable aerosols in the warehouse are separated from the rest of the warehouse Verify the construction details and the fire protection of the building or the room",
            "records": "A record confirming that the warehouse is a general purpose warehouse and is not accessible by the public Records of the building layout, building construction, FRR, building details, and fire protection A record of building details is to include a record of tags of the building elements",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 10,
        "number": null,
        "title": "Separation of class 3.1 substances: transfer points to protected places",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.35"
            ],
            "regulationRaw": "11.35",
            "guidanceUrl": null,
            "action": "Verify that the separation distance to a protected place is met",
            "records": "A record that includes— (a) the substances contained; and (b) confirmation that the prescribed separation distance is met; and (c) the type of transfer point",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 11,
        "number": null,
        "title": "Class 3.1 substances to be held in buildings of a certain type",
        "items": []
      },
      {
        "ordinal": 12,
        "number": null,
        "title": "Storage Cabinet",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.29(3)"
            ],
            "regulationRaw": "11.29(3)",
            "guidanceUrl": null,
            "action": "Verify— (a) the quantity of substances and their hazard classifications; and (b) the standard to which the cabinet is constructed; and (c) where more than one cabinet is located within a building, the aggregate capacity of the cabinets and the separation of the cabinets; and (d) for AS 1940 cabinets, the exclusion of sources of ignition around the cabinet",
            "records": "A record of— (a) the plate on the cabinet or the standard the cabinet is constructed to; and (b) the location of the cabinet; and (c) the separation distance between the cabinets (if applicable); and (d) exclusion of ignition sources",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 13,
        "number": null,
        "title": "Building types A, B, C, and D storage",
        "items": [
          {
            "ordinal": 1,
            "number": "2",
            "regulationRefs": [
              "11.29(2)"
            ],
            "regulationRaw": "11.29(2)",
            "guidanceUrl": null,
            "action": "Verify— (a) the building type; and (b) compliance with the building type in all aspects i.e. walls, roof, doors, and windows; and (c) the classification of the substance; and (d) the package sizes; and (e) the prescribed separation distances; and (f) the actual separation distances",
            "records": "A record of— (a) the quantity and hazard classes of the substances stored; and (b) the building type; and (c) the details of the FRR building elements, including suppliers' tags for doors and windows; and (d) the actual separation distances",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 14,
        "number": null,
        "title": "Storage of packages holding up to 60 litres of class 3.1 substances: separation from protected place",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.3"
            ],
            "regulationRaw": "11.3",
            "guidanceUrl": null,
            "action": "Verify that the separation distance to a protected place is met",
            "records": "A record that includes— (a) the substances contained; and (b) confirmation that the prescribed separation distance is met",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 15,
        "number": null,
        "title": "Storage of packages holding class 3.1 substances in stores inside buildings",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.31"
            ],
            "regulationRaw": "11.31",
            "guidanceUrl": null,
            "action": "Determine which provisions of regulation 11.31 apply",
            "records": "A record of the determination and the quantities of class 3 substances present",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "11.31(1)(a)"
            ],
            "regulationRaw": "11.31(1)(a)",
            "guidanceUrl": null,
            "action": "Verify— (a) that the stored substances are within the prescribed maximum; and (b) the construction details of the building, including details of the walls, ceiling, and doors; and (c) the prescribed quantity and package size limitations; and (d) if applicable, the requirements for when a door is opening into a building",
            "records": "A record of— (a) the quantity of flammable substances; and (b) the FRR elements, including suppliers' tags for doors and windows; and (c) details of compliance with prescribed requirements for a door opening into a building",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "11.31(1)(b)"
            ],
            "regulationRaw": "11.31(1)(b)",
            "guidanceUrl": null,
            "action": "Verify— (a) that the stored substances are within the prescribed maximum; and (b) the construction details of the building including details of the walls, ceiling, and doors; and (c) the prescribed quantity and package size limitations; and (d) if applicable, the requirements for when a door is opening into a building",
            "records": "A record of— (a) the quantity of flammable substances; and (b) the FRR elements, including suppliers' tags for doors and windows; and (c) details of compliance with prescribed requirements for a door opening into a building",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "11.31(1)(c)"
            ],
            "regulationRaw": "11.31(1)(c)",
            "guidanceUrl": null,
            "action": "Verify— (a) that the stored substances are within the prescribed maximum; and (b) the construction details of the building including details of the walls, ceiling, and doors; and (c) the prescribed quantity and package size limitations; and (d) if applicable, the requirements for when a door is opening into a building",
            "records": "A record of— (a) the quantity of flammable substances; and (b) the FRR elements, including suppliers' tags for doors and windows; and (c) details of compliance with prescribed requirements for a door opening into a building",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 16,
        "number": null,
        "title": "Type D storage with more than two walls in common with another building",
        "items": [
          {
            "ordinal": 1,
            "number": "5",
            "regulationRefs": [
              "11.31(3)"
            ],
            "regulationRaw": "11.31(3)",
            "guidanceUrl": null,
            "action": "Verify— (a) that the stored substances are within the prescribed maximum; and (b) the construction details of the building including details of the walls, ceiling, and doors; and (c) the prescribed quantity and package size limitations",
            "records": "A record of— (a) the quantity of flammable substances and package sizes; and (b) the FRR elements, including suppliers' tags for doors and windows",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 17,
        "number": null,
        "title": "Storage of packages holding more than 60 litres of class 3.1 substances: separation from protected place",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.34"
            ],
            "regulationRaw": "11.34",
            "guidanceUrl": null,
            "action": "Verify that the separation distance to a protected place is met",
            "records": "A record that includes— (a) the substances contained; and (b) confirmation that the prescribed separation distance is met",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 18,
        "number": null,
        "title": "Class 3.1 substances used or in open packages or containers to be held in buildings of a certain type",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.36"
            ],
            "regulationRaw": "11.36",
            "guidanceUrl": null,
            "action": "Verify the building type and the construction details of the building Determine which regulations apply",
            "records": "A record of— (a) the building FRR details including suppliers' tags for doors and windows; or (b) details of compliance with AS/NZS 4114.1:2003 e.g. a record of the plate or the supplier's verification",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 19,
        "number": null,
        "title": "Type 1 workroom or a paint mixing room",
        "items": [
          {
            "ordinal": 1,
            "number": "2",
            "regulationRefs": [
              "11.37(2)(a)"
            ],
            "regulationRaw": "11.37(2)(a)",
            "guidanceUrl": null,
            "action": "Verify— (a) that the workroom/paint mixing room holds no more than the prescribed quantity or container size; and (b) the location of the building",
            "records": "A record of container sizes, aggregate quantities, and the location of the building",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 20,
        "number": null,
        "title": "Type 2 or Type 3 workroom",
        "items": [
          {
            "ordinal": 1,
            "number": "3",
            "regulationRefs": [
              "11.37(2)(b)"
            ],
            "regulationRaw": "11.37(2)(b)",
            "guidanceUrl": null,
            "action": "Verify that the building holds no more than the prescribed quantity",
            "records": "A record of hazardous substance classes and aggregate quantities",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "4",
            "regulationRefs": [
              "11.37(4)"
            ],
            "regulationRaw": "11.37(4)",
            "guidanceUrl": null,
            "action": "Verify that the separation distances meet or exceed the prescribed separation distances",
            "records": "A record of the actual and prescribed separation distances",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 21,
        "number": null,
        "title": "Other building type - regulation 11.37(5)",
        "items": [
          {
            "ordinal": 1,
            "number": "5",
            "regulationRefs": [
              "11.37(5)"
            ],
            "regulationRaw": "11.37(5)",
            "guidanceUrl": null,
            "action": "Verify— (a) the quantity of hazardous substances; and (b) that the quantity of class 3.1 substances is not more than the specified maximum; and (c) the occupancy of the building; and (d) the construction details of that part of the building; and (e) the controls on prohibiting ignition sources",
            "records": "A record of— (a) the quantities; and (b) the building details in the vicinity of the flammable substances; and (c) the occupational details of the building",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 22,
        "number": null,
        "title": "Storage of packages holding class 3.1A, 3.1B, or 3.1C substances in retail stores",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.32(1)",
              "11.33(1)"
            ],
            "regulationRaw": "11.32(1) 11.33(1)",
            "guidanceUrl": null,
            "action": "Determine whether regulation 11.32 or 11.33 applies",
            "records": "A record of the business type and container details",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "11.32(1)(b)"
            ],
            "regulationRaw": "11.32(1)(b)",
            "guidanceUrl": null,
            "action": "Verify that the quantities of class 3.1 substances are not more than the maximum",
            "records": "A record of the quantities",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "11.33(2)(b)"
            ],
            "regulationRaw": "11.33(2)(b)",
            "guidanceUrl": null,
            "action": "Verify that requirements for separation are compliant",
            "records": "A record of the separation details",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "11.33(2)(c)"
            ],
            "regulationRaw": "11.33(2)(c)",
            "guidanceUrl": null,
            "action": "Verify that the retail store complies with section 3.4 (General Requirements for Retail Storage) of AS/NZS 3833:2007",
            "records": "A record of the building elements",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "11.33(1)(d)",
              "11.33(1)(e)"
            ],
            "regulationRaw": "11.33(1)(d) 11.33(1)(e)",
            "guidanceUrl": null,
            "action": "Verify that the building is compliant",
            "records": "A record of the separation distances Where there is an intervening wall, a record of the FRR elements of the wall",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 23,
        "number": null,
        "title": "Indoor storage or use of LPG, propane, butane, or isobutane",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "11.42(1)"
            ],
            "regulationRaw": "11.42(1)",
            "guidanceUrl": null,
            "action": "Verify that the quantities of LPG, propane, butane, or isobutane are not more than the maximum",
            "records": "A record of the quantities",
            "evidenceRequired": false
          }
        ]
      }
    ]
  },
  {
    "code": "wks17-class-3-2-and-4",
    "title": "Check sheet Location Class 3.2 and 4 substances",
    "psReference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard",
    "classScope": [],
    "revision": 1,
    "status": "draft",
    "sheet": {
      "title": "Check sheet Location Class 3.2 and 4 substances",
      "evidenceColumnLabel": "Evidence Portfolio",
      "banner": null,
      "columnHeaders": [
        "Item",
        "Regulation",
        "Action",
        "Records",
        "Comments"
      ],
      "note": "NB: Non compliances are in red",
      "declaration": "Declaration: I verify that I have examined the evidence and conducted the compliance audit as per Regulation 10.36 of the Health and Safety at Work (Hazardous Substances) Regulations 2017. All photographs in the report were personally taken by me at the specified site on the date of the report, unless stated otherwise within the report (IPS Clause 21(4)).Please note that this audit utilized an iPad and tape measure, with appropriate personal protective equipment worn on-site (IPS Clause 21(1)(d)). The issuance of a compliance certificate has been validated through inquiry, inspection, assessment, or examination, as detailed in this report (IPS Clause 21(1)(e)). In accordance with r.6.22(2) and IPS Clause 23(1), I affirm that I have assessed and found no conflict of interest or reasonably foreseeable conflict of interest in performing my duties as a compliance certifier/proxy. Site Assessor confirmation (Digital signature) IPS Clause 21(5)",
      "documentControl": {
        "Owner": "BW",
        "Revision": "1",
        "Status": "Current",
        "Date of last revision": "2026-04-25",
        "Frequency of revision": "less than 12 months"
      },
      "scopeOfAuthorisation": {
        "heading": "Scope of Authorisation",
        "text": "Locations where classes 3.2 or 4 substances are present [Regulation 10.36, Health and Safety at Work (Hazardous Substances) Regulations 2017] Conditions:",
        "confirmation": "I can confirm that I have checked that the certification process has been carried within my scope of authorisation. Site Assessor confirmation (Digital signature) IPS Clause 21(5)"
      },
      "reference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard HSW (HS) Regulations of 2017",
      "footer": "Section 2/2",
      "kind": "location",
      "subjectBlockTitle": null,
      "subjectBlock": [],
      "unitBlockTitle": null,
      "unitBlock": null,
      "authorisation": null,
      "certificate": null
    },
    "sections": [
      {
        "ordinal": 1,
        "number": null,
        "title": "Temperature control plans for class 3.2 and 4 substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "10.22(2)"
            ],
            "regulationRaw": "10.22(2)",
            "guidanceUrl": null,
            "action": "Verify that there is a temperature control plan and system in place",
            "records": "A record of the temperature control plan and system, or a reference to the plan",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "10.22(2)(a)"
            ],
            "regulationRaw": "10.22(2)(a)",
            "guidanceUrl": null,
            "action": "Verify that the temperature control plan monitors and controls the temperature of the space in which the substance is located and prevents the temperature exceeding the prescribed temperature",
            "records": "A record of elements of the plan, or a reference to the plan",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "10.22(2)(b)"
            ],
            "regulationRaw": "10.22(2)(b)",
            "guidanceUrl": null,
            "action": "Verify steps that are to be taken, if the prescribed temperature is exceeded, to prevent the emergency temperature being reached",
            "records": "A record of the elements of the plan, or a reference to the plan",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 2,
        "number": "2",
        "title": "Boundary of controlled zones for class 3.2 and 4 substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "10.28"
            ],
            "regulationRaw": "10.28",
            "guidanceUrl": null,
            "action": "Determine which subclause applies",
            "records": "A record of the subclause",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "10.28(2)",
              "10.28(4)"
            ],
            "regulationRaw": "10.28(2) 10.28(4) Schedule 9",
            "guidanceUrl": null,
            "action": "Verify the FRR of the wall Verify the separation distance to the boundary of the controlled zone",
            "records": "A record of the wall FRR details or a record of the actual and prescribed distances or both",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 3,
        "number": null,
        "title": "Class 4.1.1, 4.1.2, and 4.1.3 substances to be segregated from incompatible substances and likelihood of unintended ignition to be reduced",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "10.5"
            ],
            "regulationRaw": "10.5",
            "guidanceUrl": null,
            "action": "Verify that the class 3.2 or 4 substances are segregated from the incompatible substances",
            "records": "A record that— (a) identifies the hazardous substance location; and (b) identifies the classes of substances present; and (c) notes whether there are any incompatible substances nearby; and (d) specifies the means of segregation",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "10.23"
            ],
            "regulationRaw": "10.23",
            "guidanceUrl": null,
            "action": "For class 4.1.1 substances that may cause fire through friction, verify that if any substances with UN serial numbers UN1331, UN1343, UN1944, UN1945, or UN2254 are present, they are not subject to more than 50% of the minimum amount of friction required to cause ignition",
            "records": "A record of the following: (a) the quantities of substances: (b) confirmation of compliance",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "10.24(1)(a)"
            ],
            "regulationRaw": "10.24(1)(a)",
            "guidanceUrl": null,
            "action": "Verify whether class 4.1.2A, 4.1.2B, 4.1.2C, or 4.1.2D substances are in a conforming secured storage area",
            "records": "A record of the following: (a) the quantities of the substances: (b) the details of section 5 of AS/NZS 5026:2012",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "10.24(2)(a)"
            ],
            "regulationRaw": "10.24(2)(a)",
            "guidanceUrl": null,
            "action": "Verify that class 4.1.2A, 4.1.2B, 4.1.2C, 4.1.2D, 4.1.2E, or 4.1.2F substances in packaging or containers are handled in accordance with regulations 10.5, 10.21, 10.22, 10.24(5), and 10.24(6)",
            "records": "A record that— (a) lists the nature of the segregation; and (b) lists the ignition prevention measures; and (c) lists the temperature control measures; and (d) confirms the substances are not subject to impact or shock; and (e) confirms compliance with the friction limits",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "10.24(2)(b)",
              "10.24(3)"
            ],
            "regulationRaw": "10.24(2)(b) 10.24(3)",
            "guidanceUrl": null,
            "action": "Verify that the packaging or containers of class 4.1.2A, 4.1.2B, 4.1.2C, 4.1.2D, 4.1.2E, or 4.1.2F substances have a maximum capacity and thermal properties that will not cause or contribute to a fire or explosion",
            "records": "A record that— (a) confirms packaging is compliant; and (b) confirms the thermal properties are compliant",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": "6",
            "regulationRefs": [
              "10.24(7)"
            ],
            "regulationRaw": "10.24(7)",
            "guidanceUrl": null,
            "action": "Verify that any class 4.1.2A substances are not: (a) more than 500g per package or container: (b) transported by sea, air, public road, or public railway",
            "records": "A record of the following: (a) the quantity of class 4.1.2 substances: (b) confirmation of transportation compliance",
            "evidenceRequired": false
          },
          {
            "ordinal": 7,
            "number": "7",
            "regulationRefs": [
              "10.25(1)"
            ],
            "regulationRaw": "10.25(1)",
            "guidanceUrl": null,
            "action": "For class 3.2 and 4.1.3 substances, verify that— (a) the minimum concentration of desensitising agent has been determined; and (b) there are procedures to ensure the desensitising agent does not fall below 125% of the minimum concentration",
            "records": "A record of the minimum concentration and the procedure",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 4,
        "number": null,
        "title": "Class 3.2 and 4 substances to be secured",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "10.4(1)"
            ],
            "regulationRaw": "10.4(1)",
            "guidanceUrl": null,
            "action": "Verify that the substances are present in quantities specified in Table 2 of Schedule 9 of the Regulations",
            "records": "A record that identifies— (a) the hazardous substance location; and (b) the quantity of hazardous substances present",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "10.4(1)(a)"
            ],
            "regulationRaw": "10.4(1)(a)",
            "guidanceUrl": null,
            "action": "Verify that class 4.1.2A, 4.1.2B, 4.1.2C, and 4.1.2D substances are secured to the standard prescribed in regulation 10.24(1)",
            "records": "A record confirming compliance with the elements of section 5 of AS/NZS 5026:2012",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "10.4(1)(b)"
            ],
            "regulationRaw": "10.4(1)(b)",
            "guidanceUrl": null,
            "action": "Verify that for class 3.2 substances and all other class 4 substances, the hazardous substance location is secured from access by persons other than those permitted by the PCBU to access the substance",
            "records": "A record that specifies the means by which the substances are secured",
            "evidenceRequired": false
          }
        ]
      }
    ]
  },
  {
    "code": "wks17-class-5-1-1-and-5-1-2",
    "title": "Check sheet Location Class 5.1.1 and 5.1.2 substances",
    "psReference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard",
    "classScope": [],
    "revision": 1,
    "status": "draft",
    "sheet": {
      "title": "Check sheet Location Class 5.1.1 and 5.1.2 substances",
      "evidenceColumnLabel": "EVIDENCE PORTFOLIO",
      "banner": "Requirements specific to class 5.1.1 and 5.1.2 substances",
      "columnHeaders": [
        "Item",
        "Regulation",
        "Action",
        "Records",
        "Comments"
      ],
      "note": null,
      "declaration": "Declaration: I verify that I have examined the evidence and conducted the compliance audit as per Regulation 12.17 of the Health and Safety at Work (Hazardous Substances) Regulations 2017. All photographs in the report were personally taken by me at the specified site on the date of the report, unless stated otherwise within the report (IPS Clause 21(4)).Please note that this audit utilized an iPad and tape measure, with appropriate personal protective equipment worn on-site (IPS Clause 21(1)(d)).The issuance of a compliance certificate has been validated through inquiry, inspection, assessment, or examination, as detailed in this report (IPS Clause 21(1)(e)). In accordance with r.6.22(2) and IPS Clause 23(1), I affirm that I have assessed and found no conflict of interest or reasonably foreseeable conflict of interest in performing my duties as a compliance certifier/proxy. Site Assessor confirmation (Digital signature) IPS Clause 21(5)",
      "documentControl": {
        "Owner": "BW",
        "Revision": "1",
        "Status": "Current",
        "Date of last revision": "2024-04-25"
      },
      "scopeOfAuthorisation": {
        "heading": "Scope of Authorisation",
        "text": "Locations where classes 5.1.1 or 5.1.2 substances are present [Regulation 12.17, Health and Safety at Work (Hazardous Substances) Regulations 2017] Conditions:",
        "confirmation": "I can confirm that I have checked that the certification process has been carried within my scope of authorisation. Site Assessor confirmation (Digital signature) IPS Clause 21(5)"
      },
      "reference": null,
      "footer": "Section 2/2",
      "kind": "location",
      "subjectBlockTitle": null,
      "subjectBlock": [],
      "unitBlockTitle": null,
      "unitBlock": null,
      "authorisation": null,
      "certificate": null
    },
    "sections": [
      {
        "ordinal": 1,
        "number": "1",
        "title": "Class 5.1.1 and 5.1.2 substances to be secured",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "12.18(b)"
            ],
            "regulationRaw": "12.18(b)",
            "guidanceUrl": null,
            "action": "Verify— (a) that the quantity exceeds the threshold specified in Table 6 of Schedule 10 of the Regulations; and (b) that the hazardous substance location is secured from access by persons other than those permitted by the PCBU to access the substance",
            "records": "Evidence to be provided: A record that— (a) identifies the hazardous substance location; and (b) identifies the means by which the substances are secured",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 2,
        "number": "2",
        "title": "Likelihood of unintended ignition to be reduced",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "12.9(1)(a)"
            ],
            "regulationRaw": "12.9(1)(a)",
            "guidanceUrl": null,
            "action": "Verify compliance with regulation 12.5(5)",
            "records": "Evidence to be provided: A record of the temperature control details To also provide substance decomposition temperature and normal working temperature",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "12.9(1)(b)"
            ],
            "regulationRaw": "12.9(1)(b)",
            "guidanceUrl": null,
            "action": "Verify that the area around the class 5 substance is free of incompatible substances, as defined in regulation 12.1",
            "records": "Evidence to be provided: A record of segregation details If there are 2 or more other substances provide their state and reactivity to confirm compatibility",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "12.9(1)(c)"
            ],
            "regulationRaw": "12.9(1)(c)",
            "guidanceUrl": null,
            "action": "Verify the details of separation from ignition sources",
            "records": "Evidence to be provided: A record of the separation distance or walls Confirm requirements of table 4 Schedule 10 are met.",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "12.9(1)(d)"
            ],
            "regulationRaw": "12.9(1)(d)",
            "guidanceUrl": null,
            "action": "Verify separation of particulate matter or gas from ignition sources",
            "records": "Evidence to be provided: A record of the separation distance or walls",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "12.9(1)(f)"
            ],
            "regulationRaw": "12.9(1)(f)",
            "guidanceUrl": null,
            "action": "Verify that there is no ability to ingress electrical equipment",
            "records": "Evidence to be provided: A record of the separation distance or walls All electrical equipment, level switches, transmitters e.t.c to be IP rated",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": "6",
            "regulationRefs": [
              "12.9(2)"
            ],
            "regulationRaw": "12.9(2)",
            "guidanceUrl": null,
            "action": "Verify that containers are closed",
            "records": "Evidence to be provided: A note, photograph, or equivalent",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 3,
        "number": "3",
        "title": "Control adverse effects of unintended combustion of class 5.1.1 and 5.1.2 substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "12.12(1)(a)"
            ],
            "regulationRaw": "12.12(1)(a)",
            "guidanceUrl": null,
            "action": "Verify that a controlled zone is established and that persons not personally permitted within the controlled zone are excluded",
            "records": "Evidence to be provided: Site plan to show a record of the controlled zone",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "12.12(1)(b)"
            ],
            "regulationRaw": "12.12(1)(b)",
            "guidanceUrl": null,
            "action": "Verify that the separation requirements comply with the requirements of regulation 12.9(1)(b)(i) and (c) or 12.9(1)(b)(ii) and (c)",
            "records": "Evidence to be provided: A record of the means by which the separation is established State type and fire resistance of wall Pictures CCC to be attached if applicable If applicable check requirements of table 3 in Schedule 10 are met",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "12.12(2)"
            ],
            "regulationRaw": "12.12(2)",
            "guidanceUrl": null,
            "action": "Verify that regulations 12.9(1)(d), (e), (f), and (if a class 5.1.1 or 5.1.2 substance is manufactured or used) 12.10 are met any area where particulate matter or vapour from a substance in class 5.1.1 or a gas in class 5.1.2A is likely to form (including any ventilation outlet or aperture) is separated from any ignition source to the degree provided in paragraph (c); and arrangements are in place so that— (i) every person entering the location is free of any incompatible material; and (ii) direct contact by any person at the location with a class 5.1.1 or 5.1.2 substance is prevented; and (iii) accumulation of a class 5.1.1 or 5.1.2 substance on personal protective equipment inside the location is prevented, unless— (A) the personal protective equipment complies with regulation 12.6 or 12.11; and (B) any material that has accumulated is collected and removed from the location immediately; and (C) the requirements of regulation 12.7(2) and (4) are met; and (iv) the accumulation of incompatible substances at the location is prevented; and",
            "records": "Evidence to be provided: A record of the means of compliance",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "12.12(3)"
            ],
            "regulationRaw": "12.12(3)",
            "guidanceUrl": null,
            "action": "Verify— (a) the separation of the interior of a proximate building that is a place of regular habitation and not dedicated to the use or manufacture of the hazardous substance; and (b) the separation of any place where a person may be legally present in the controlled zone",
            "records": "Evidence to be provided: A record of the means of separation",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 4,
        "number": "4",
        "title": "Fixed structures to be compatible",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "12.18"
            ],
            "regulationRaw": "12.18",
            "guidanceUrl": null,
            "action": "Verify that any fixed structure or equipment within the location is constructed of compatible material and is not an ignition source",
            "records": "Evidence to be provided: A record of material and construction details",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 5,
        "number": "5",
        "title": "PPE for class 5.1.1 and 5.1.2 substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "12.6(1)",
              "12.6(2)",
              "12.6(3)",
              "12.6(4)",
              "12.6(5)",
              "12.6(6)"
            ],
            "regulationRaw": "12.6(1) 12.6(2) 12.6(3) 12.6(4) 12.6(5) 12.6(6)",
            "guidanceUrl": null,
            "action": "Review the hazardous substances and the nature of the activities and verify the PPE is suitable",
            "records": "Evidence to be provided: A record that conveys— (a) the availability of the PPE; and (b) the nature of the PPE; and (c) the compatibility of the PPE with the substance; and (d) that the substance does not accumulate on the PPE; and (e) that the PPE does not cause the substance to combust A record that confirms— (a) that the PPE material cannot be degraded in the specified time; and (b) the suitability of the PPE for the operating temperatures; and (c) that the instructions are accessible; and (d) that the instructions are readily understandable",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "12.11"
            ],
            "regulationRaw": "12.11",
            "guidanceUrl": null,
            "action": "Unless the hazardous substance location has only 65-70% aqueous nitric acid, verify whether combustion is intended or contact with incompatible substances or ignition sources, or exposure to greater temperature than the limit, is anticipated",
            "records": "Evidence to be provided: A record of whether— (a) combustion is intended; and (b) contact or exposure is intended or anticipated",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "12.11(1)"
            ],
            "regulationRaw": "12.11(1)",
            "guidanceUrl": null,
            "action": "Verify that the worker uses PPE at any time— (a) a class 5.1.1 or 5.1.2 substance comes into contact with an ignition source or an incompatible substance or material or may be exposed to a greater temperature than the limit set in regulation 12.5(5); and (b) that it is reasonable to expect that such contact or exposure might accidently occur",
            "records": "Evidence to be provided: A record that refers to— (a) the availability and nature of the PPE; and (b) evidence that the PPE cannot be degraded; and (c) the maintenance documentation; and (d) the operating procedure; and (e) the accessibility of the documentation",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "12.11(2)"
            ],
            "regulationRaw": "12.11(2)",
            "guidanceUrl": null,
            "action": "Verify the PPE— (a) is designed, constructed, and operated so as to prevent the substance making direct contact with the wearer or user; and (b) meets the requirements of regulation 12.6(4), (5), and (6)",
            "records": "Evidence to be provided: A record of— (a) the matters referred to in item three above; and (b) fit tests",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 6,
        "number": "6",
        "title": "Arrangements to prevent contact with and accumulation of class 5.1.1 and 5.1.2 substances and incompatible material",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "12.9(1)(e)"
            ],
            "regulationRaw": "12.9(1)(e)",
            "guidanceUrl": null,
            "action": "Verify that there are compliant PPE and handling procedures",
            "records": "Evidence to be provided: A record of the following: (a) the documented procedure, a copy of the header and contents of the documented procedure, or a unique reference to identify the documented procedure: (b) confirmation that the procedural requirementsof regulation 12.9(1)(e) are complied with: (c) confirmation that the documented procedure is being implemented at the location",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 7,
        "number": "7",
        "title": "Locations where class 5.1.1 and 5.1.2 substances are manufactured or used",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "12.19"
            ],
            "regulationRaw": "12.19",
            "guidanceUrl": null,
            "action": "Verify that, if class 5.1.1 or 5.1.2 substances are manufactured or used, there are documented procedures to ensure that every person leaving the location is free of any class 5.1.1 or 5.1.2 substance",
            "records": "",
            "evidenceRequired": false
          }
        ]
      }
    ]
  },
  {
    "code": "wks17-class-6-1a-6-1b-6-1c-8-2a-8",
    "title": "Check sheet Location Class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
    "psReference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard",
    "classScope": [],
    "revision": 1,
    "status": "draft",
    "sheet": {
      "title": "Check sheet Location Class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
      "evidenceColumnLabel": "Evidence Portfolio",
      "banner": null,
      "columnHeaders": [
        "Item",
        "Regulation",
        "Action",
        "Records",
        "Comments"
      ],
      "note": "NB: Non compliances are in red",
      "declaration": "Declaration: I verify that I have examined the evidence and conducted the compliance audit as per Regulation 13.38 of the Health and Safety at Work (Hazardous Substances) Regulations 2017. All photographs in the report were personally taken by me at the specified site on the date of the report, unless stated otherwise within the report (IPS Clause 21(4)).Please note that this audit utilized an iPad and tape measure, with appropriate personal protective equipment worn on-site (IPS Clause 21(1)(d)). The issuance of a compliance certificate has been validated through inquiry, inspection, assessment, or examination, as detailed in this report (IPS Clause 21(1)(e)). In accordance with r.6.22(2) and IPS Clause 23(1), I affirm that I have assessed and found no conflict of interest or reasonably foreseeable conflict of interest in performing my duties as a compliance certifier/proxy. Site Assessor confirmation (Digital signature) IPS Clause 21(5)",
      "documentControl": {
        "Owner": "BW",
        "Revision": "1",
        "Status": "Current",
        "Date of last revision": "2025-04-25",
        "Frequency of revision": "less than 12 months"
      },
      "scopeOfAuthorisation": {
        "heading": "Scope of Authorisation",
        "text": "Locations where classes 6 or 8 substances are present [Regulation 13.38, Health and Safety at Work (Hazardous Substances) Regulations 2017] Conditions:",
        "confirmation": "I can confirm that I have checked that the certification process has been carried within my scope of authorisation. Site Assessor confirmation (Digital signature) IPS Clause 21(5)"
      },
      "reference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard HSW (HS) Regulations of 2017",
      "footer": "Section 2/2",
      "kind": "location",
      "subjectBlockTitle": null,
      "subjectBlock": [],
      "unitBlockTitle": null,
      "unitBlock": null,
      "authorisation": null,
      "certificate": null
    },
    "sections": [
      {
        "ordinal": 1,
        "number": null,
        "title": "Requirements specific to class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "13.9(1)(a)",
              "13.9(2)",
              "14.3",
              "14.4"
            ],
            "regulationRaw": "13.9(1)(a) 13.9(2) 14.3 14.4",
            "guidanceUrl": null,
            "action": "If there is a class 6.1A or 6.1B substance or any class 6.1 substance that requires a controlled substance licence, verify that— (a) the substance is under the personal control of a certified handler; or (b) if being applied by aerial application, a pilot with a chemical rating is present; or (c) if the substance is handled by another person who is not a certified handler, the certified handler— (i) is present at the place where the substance is being handled; and (ii) has provided guidance to the person in respect of the handling; and (iii) is available at all times to provide assistance to the person while the substance is being handled by the person; or (d) is secure",
            "records": "A record of the following: (a) confirmation of the need for a controlled substance licence: (b) the names of the certified handlers and their certificate numbers: (c) the certificate expiry dates: (d) the procedure(s) and the guidance that have been provided: (e) details of the secure containment",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 2,
        "number": "2",
        "title": "Separation of class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
        "items": [
          {
            "ordinal": 1,
            "number": "2",
            "regulationRefs": [
              "13.4"
            ],
            "regulationRaw": "13.4",
            "guidanceUrl": null,
            "action": "For class 6.1A, 6.1B, or 6.1C substances, verify that if an intervening wall is utilised, the requirements prescribed in regulation 13.40 are complied with",
            "records": "A record of— (a) the height of the wall in relation to the place being protected and the containers in the store; and (b) the marking indicating the maximum storage height; and (c) the wall FRR",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "3",
            "regulationRefs": [
              "13.41"
            ],
            "regulationRaw": "13.41",
            "guidanceUrl": null,
            "action": "For class 6.1A, 6.1B, or 6.1C substances, verify that the substances and stores meet the prescribed separation distances from protected places",
            "records": "A record of the following: (a) the actual and prescribed separation distances: (b) in a retail store, that the containers are closed and do not include class 6.1A substances",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "4",
            "regulationRefs": [
              "13.42"
            ],
            "regulationRaw": "13.42",
            "guidanceUrl": null,
            "action": "Minimum separation between public places and hazardous substance locations containing packaged class 6.1 substance. For class 6.1A, 6.1B, or 6.1C substances, verify that— (a) the substances and stores meet the prescribed separation distances from public places; and (b) in a retail store that holds class 6.1B or 6.1C substances for retail sale and the packages remain closed, the minimum separation distance from and within the building is zero",
            "records": "",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "5",
            "regulationRefs": [
              "13.43"
            ],
            "regulationRaw": "13.43",
            "guidanceUrl": null,
            "action": "Minimum separation between protected places and hazardous substance locations containing packaged class 8.2A or 8.2B substances. For class 8.2A or 8.2B substances, verify that: (a) the substances and stores meet the minimum prescribed separation distances for— (i) stores where containers are opened; and (ii) stores where the containers remain closed; and (b) in any retail store to which the public has access to class 8.2A or 8.2B substances for retail sale, the packages remain closed",
            "records": "A record of the following: (a) the actual and prescribed separation distances: (b) in a retail store, that the containers are closed: (c) whether the protected place is on-site and integral: (d) the measures taken to control hazards and minimise risk",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "6",
            "regulationRefs": [
              "17.28"
            ],
            "regulationRaw": "17.28",
            "guidanceUrl": null,
            "action": "Verify that a tank containing a class 6.1A, 6.2B, or 6.1C substance (but not a 6.1D substance for the purposes of this performance standard) that does not have a 2.1.1, 2.1.2, or 3.1 classification meets the minimum prescribed separation distances from a protected place and a public place",
            "records": "A record of— (a) the capacity of the tank; and (b) actual and prescribed separation distances",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": "7",
            "regulationRefs": [
              "17.29"
            ],
            "regulationRaw": "17.29",
            "guidanceUrl": null,
            "action": "Verify that a tank containing a class 8.2A or 8.2B substance that does not have a 2.1.1, 2.1.2, 3.1, 6.1A, 6.2B, or 6.1C classification meets the prescribed separation distances from a protected place or public place",
            "records": "A record of— (a) the capacity of the tank; and (b) actual and prescribed separation distances",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 3,
        "number": "3",
        "title": "Class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances to be segregated from incompatible substances or material",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "13.29(2)"
            ],
            "regulationRaw": "13.29(2)",
            "guidanceUrl": null,
            "action": "Verify whether any substances or materials specified in Schedule 15 of the Regulations which are incompatible with class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances are present",
            "records": "A record of the substances",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "13.29(1)",
              "13.29(3)"
            ],
            "regulationRaw": "13.29(1) 13.29(3)",
            "guidanceUrl": null,
            "action": "Verify that— (a) the hazardous substances are not in contact with incompatible substances; and (b) containers of incompatible substances are stored separately",
            "records": "A record of the means of compliance",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 4,
        "number": "4",
        "title": "Stores for class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "13.35(1)"
            ],
            "regulationRaw": "13.35(1) https://www.worksafe.govt.nz/laws-and-regulations/operational-policy-framework/operational-policies/policy-clarification-class-6-and-8/",
            "guidanceUrl": "https://www.worksafe.govt.nz/laws-and-regulations/operational-policy-framework/operational-policies/policy-clarification-class-6-and-8/",
            "action": "Verify that a store containing a class 6 or 8",
            "records": "A record of— (a) the floor area of the store; and (b) the access for emergency services; and (c) the details of the store; and (d) the number of exits; and (e) any authorisation from WorkSafe; and (f) secondary containment details; and (g) ventilation details; and (h) procedures to minimise stack collapse or damage; and (i) the security; and (j) segregation details; and (k) any sources of heat",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "13.35(1)"
            ],
            "regulationRaw": "13.35(1)",
            "guidanceUrl": null,
            "action": "Verify that a store containing a class 6 or 8 substance (or both) and which is opened is also compliant with the additional prescribed requirements",
            "records": "A record of— (a) shower and eyewash facilities, including the name plate; and (b) shower and eyewash facilities having been tested; and (c) hand-washing facilities",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 5,
        "number": "5",
        "title": "Indoor storage cabinets for class 6.1A, 6.1B, and 6.1C substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "13.36(1)"
            ],
            "regulationRaw": "13.36(1)",
            "guidanceUrl": null,
            "action": "For each hazardous substance location that is an indoor storage cabinet for class 6.1A, 6.1B, or 6.1C substances referred to in regulation 13.34(1), verify that the cabinet is— (a) compliant; and (b) located in accordance with the prescribed requirements; and (c) marked as prescribed",
            "records": "A record of— (a) the location of the cabinet; and (b) the plate of the cabinet; and (c) the markings of the cabinet; and (d) the quantities in the cabinet",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "13.36(1)"
            ],
            "regulationRaw": "13.36(1)",
            "guidanceUrl": null,
            "action": "Verify that— (a) there are no incompatibles inside the cabinet; and (b) there is a nearby source of water for hand-washing",
            "records": "A confirmatory record",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 6,
        "number": "6",
        "title": "Indoor storage cabinets for class 8.2A and 8.2B substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "13.37(1)"
            ],
            "regulationRaw": "13.37(1)",
            "guidanceUrl": null,
            "action": "For each hazardous substance location that is an indoor storage cabinet for a class 8.2A or 8.2B substance (or both) referred to in regulation 13.34(1), verify that the maximum quantity of hazardous substance is not exceeded, and the cabinet is— (a) compliant; and (b) located in accordance with the prescribed requirements; and (c) marked as prescribed",
            "records": "A record of— (a) the location of the cabinet; and (b) the plate of the cabinet; and (c) the markings of the cabinet; and (d) the quantities in the cabinet",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "13.37(1)"
            ],
            "regulationRaw": "13.37(1)",
            "guidanceUrl": null,
            "action": "Verify that— (a) there are no incompatibles inside the cabinet; and (b) there is a nearby source of water for hand-washing",
            "records": "A confirmatory record",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 7,
        "number": "7",
        "title": "Fixed structures to be compatible",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "13.39(g)"
            ],
            "regulationRaw": "13.39(g)",
            "guidanceUrl": null,
            "action": "Verify that any fixed structure or installed equipment is constructed of compatible material and is not an ignition source",
            "records": "A record of the general nature of the structures or installed equipment",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 8,
        "number": "8",
        "title": "Equipment and PPE for class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "13.7"
            ],
            "regulationRaw": "13.7",
            "guidanceUrl": null,
            "action": "Verify that when a class 6 or 8 substance is being used at a hazardous substance location— (a) the equipment used to handle the substance is compliant; and (b) the equipment is accompanied by documentation covering the use and maintenance of the equipment; and (c) the documentation is readily available and understandable; and (d) the workplace has the facilities that are specified in a safe work instrument (if applicable)",
            "records": "A record of— (a) the equipment and the state of it; and (b) either the documentation or a note referencing the documentation; and (c) the use and maintenance of the equipment; and (d) the facilities",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 9,
        "number": "9",
        "title": "Clean-up materials and equipment for class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "13.45"
            ],
            "regulationRaw": "13.45",
            "guidanceUrl": null,
            "action": "Verify that equipment, materials, and chemicals are available",
            "records": "Records of— (a) the nature of the equipment, materials, and chemicals; and (b) where they are located",
            "evidenceRequired": false
          }
        ]
      }
    ]
  },
  {
    "code": "wks17-general",
    "title": "General location requirements",
    "psReference": "Health and Safety at Work (Hazardous Substances—Location Compliance Certification for Classes 2 to 6, and 8) Performance Standard",
    "classScope": [],
    "revision": 4,
    "status": "draft",
    "sheet": {
      "title": null,
      "evidenceColumnLabel": "Evidence Portfolio",
      "banner": null,
      "columnHeaders": [
        "Item",
        "Regulation",
        "Action",
        "Records",
        "Comments"
      ],
      "note": "NB: Non compliances are in red",
      "declaration": null,
      "documentControl": null,
      "scopeOfAuthorisation": null,
      "reference": null,
      "footer": "Section 1/2",
      "kind": "location",
      "subjectBlockTitle": null,
      "subjectBlock": [],
      "unitBlockTitle": null,
      "unitBlock": null,
      "authorisation": null,
      "certificate": null
    },
    "sheetByClass": {
      "class_6_8": {
        "title": "Check sheet Location Class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
        "banner": "General location requirements specific to Class 6.1A, 6.1B, 6.1C, 8.2A, and 8.2B substances",
        "declaration": "Declaration: I verify that I have examined the evidence and conducted the compliance audit as per Regulation 13.38 of the Health and Safety at Work (Hazardous Substances) Regulations 2017. All photographs in the report were personally taken by me at the specified site on the date of the report, unless stated otherwise within the report (IPS Clause 21(4)).Please note that this audit utilized an iPad and tape measure, with appropriate personal protective equipment worn on-site (IPS Clause 21(1)(d)). The issuance of a compliance certificate has been validated through inquiry, inspection, assessment, or examination, as detailed in this report (IPS Clause 21(1)(e)). In accordance with r.6.22(2) and IPS Clause 23(1), I affirm that I have assessed and found no conflict of interest or reasonably foreseeable conflict of interest in performing my duties as a compliance certifier/proxy. Site Assessor confirmation (Digital signature) IPS Clause 21(5)"
      },
      "class_2_3": {
        "title": "Requirements for Class 2 and 3.1",
        "banner": null,
        "declaration": "Declaration: I verify that I have examined the evidence and conducted the compliance audit as per Regulation 10.34 of the Health and Safety at Work (Hazardous Substances) Regulations 2017. All photographs in the report were personally taken by me at the specified site on the date of the report, unless stated otherwise within the report (IPS Clause 21(4)).Please note that this audit utilized an iPad and tape measure, with appropriate personal protective equipment worn on-site (IPS Clause 21(1)(d)). The issuance of a compliance certificate has been validated through inquiry, inspection, assessment, or examination, as detailed in this report (IPS Clause 21(1)(e)). In accordance with r.6.22(2) and IPS Clause 23(1), I affirm that I have assessed and found no conflict of interest or reasonably foreseeable conflict of interest in performing my duties as a compliance certifier/proxy. Site Assessor confirmation (Digital signature) IPS Clause 21(5)"
      },
      "class_5_1": {
        "title": "Check sheet Location Class 5.1.1 and 5.1.2 substances",
        "banner": "General location requirements specific to class 5.1.1 and 5.1.2 substances",
        "declaration": null
      },
      "class_3_2_4": {
        "title": "Check sheet Location Class 3.2 and 4 substances",
        "banner": "Process and information requirements applying to certification of hazardous substance locations generally",
        "declaration": "Declaration: I verify that I have examined the evidence and conducted the compliance audit as per Regulation 10.36 of the Health and Safety at Work (Hazardous Substances) Regulations 2017. All photographs in the report were personally taken by me at the specified site on the date of the report, unless stated otherwise within the report (IPS Clause 21(4)).Please note that this audit utilized an iPad and tape measure, with appropriate personal protective equipment worn on-site (IPS Clause 21(1)(d)). The issuance of a compliance certificate has been validated through inquiry, inspection, assessment, or examination, as detailed in this report (IPS Clause 21(1)(e)). In accordance with r.6.22(2) and IPS Clause 23(1), I affirm that I have assessed and found no conflict of interest or reasonably foreseeable conflict of interest in performing my duties as a compliance certifier/proxy. Site Assessor confirmation (Digital signature) IPS Clause 21(5)"
      }
    },
    "sections": [
      {
        "ordinal": 1,
        "number": "1",
        "title": "Determining which regulations apply",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_6_8": [
                "10.34",
                "10.36",
                "12.17",
                "12.42",
                "13.38"
              ],
              "class_2_3": [
                "10.34"
              ],
              "class_5_1": [
                "12.17"
              ],
              "class_3_2_4": [
                "10.36"
              ]
            },
            "regulationRaw": "10.34 10.36 12.17 12.42 13.38",
            "guidanceUrl": null,
            "action": "Verify that the hazardous substances are present at the site— (a) in quantities exceeding the threshold quantities specified in the Regulations for the hazardous substances; and (b) for periods of time that trigger the relevant requirement to establish a hazardous substance location under the Regulations",
            "records": "A record of— (a) the maximum quantities of the hazardous substances, identified by subclass; and (b) the thresholds that are exceeded",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [],
            "regulationRaw": "All",
            "guidanceUrl": null,
            "action": "Ascertain— (a) whether the PCBU has been granted any exemption or approval that is relevant to the hazardous substance location; and (b) the extent of the exemption or approval including any conditions; and (c) whether any provisions of Schedule 1 (Transitional, Savings, and related provisions) of the Regulations apply",
            "records": "A copy of the exemption or approval A note recording the provisions of Schedule 1 of the Regulations that apply (if any)",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 2,
        "number": "2",
        "title": "Notification requirements",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_6_8": [
                "13.34(4)"
              ],
              "class_2_3": [
                "10.34(1)(a)"
              ],
              "class_5_1": [
                "12.8(4)"
              ],
              "class_3_2_4": [
                "10.26(2)"
              ]
            },
            "regulationRaw": "13.34(4)",
            "guidanceUrl": null,
            "action": "Verify— (a) either— (i) the notification that has been made; or (ii) the most recent location compliance certificate; and (b) the details of the notification or the most recent location compliance certificate including: (i) the name of the company and the PCBU; and (ii) the street address of the workplace; and (c) either— (i) that the maximum quantity and classification of hazardous substances held are consistent with the notification or most recent location compliance certificate; or (ii) if the quantity of hazardous substances held exceeds the quantity notified or set out in the location compliance certificate, that a new notification has been made",
            "records": "A record of— (a) either— (i) the notification; or (ii) the location compliance certificate; or (iii) a unique reference to identify the notification or certificate; and (b) the quantities notified for each relevant class of substance; and (c) the quantities present",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 3,
        "number": "3",
        "title": "Information, instruction, and training",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "4.5"
            ],
            "regulationRaw": "4.5",
            "guidanceUrl": null,
            "action": "Verify that there is a process for each worker to receive relevant information and training",
            "records": "A record of the process",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "4.5(2)"
            ],
            "regulationRaw": "4.5(2)",
            "guidanceUrl": null,
            "action": "Verify that the requirement to provide information to workers is met",
            "records": "A sample record of the worker’s instruction and training or a reference to the worker’s instruction and training",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "4.5(5)"
            ],
            "regulationRaw": "4.5(5)",
            "guidanceUrl": null,
            "action": "Verify that there is a record of the training and instruction referred to in regulation 4.5(3) for each worker and that this record is available for inspection",
            "records": "A sample record of the worker’s instruction and training or a reference to the worker’s instruction and training",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "4.5(6)"
            ],
            "regulationRaw": "4.5(6)",
            "guidanceUrl": null,
            "action": "Verify that where information, instruction, and training were not required for a worker, the PCBU can demonstrate that the worker’s previous experience is equivalent",
            "records": "A record of the process the PCBU followed, a sample of one of the records obtained from the PCBU, or a reference to the process or record",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 4,
        "number": "4",
        "title": "Signage",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "2.5(1)"
            ],
            "regulationRaw": "2.5(1)",
            "guidanceUrl": null,
            "action": "Determine whether signs are required",
            "records": "A record of the quantities present, as compared to the threshold quantities",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "2.5(2)"
            ],
            "regulationRaw": "2.5(2)",
            "guidanceUrl": null,
            "action": "Verify that the signs are compliant",
            "records": "Photographs of the signs",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "2.6(1)"
            ],
            "regulationRaw": "2.6(1)",
            "guidanceUrl": null,
            "action": "Verify that compliant signage is positioned at all required entrances to the building and land",
            "records": "A record of required entrances to the building and land or marked up plan Photographs of the signs if practical. The photographs must include sufficient landscape details to confirm the location. If photographs are not practical, a note confirming compliance",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "2.6(3)"
            ],
            "regulationRaw": "2.6(3)",
            "guidanceUrl": null,
            "action": "Verify that compliant signage is displayed at each required room or compartment entrance",
            "records": "A list of all rooms or a marked-up plan Photographs of the signs if practical If photographs are not practical, a note confirming compliance",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "2.6(4)"
            ],
            "regulationRaw": "2.6(4)",
            "guidanceUrl": null,
            "action": "Verify that compliant signage is displayed immediately next to each outdoor area",
            "records": "A list of all outdoor areas or a marked-up plan Photographs of the signs if practical If photographs are not practical, a note confirming compliance",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 5,
        "number": "5",
        "title": "Fire extinguishers",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "5.3(1)"
            ],
            "regulationRaw": "5.3(1)",
            "guidanceUrl": null,
            "action": "Determine whether fire extinguishers are required",
            "records": "A record of the quantities present, as compared to the threshold quantities",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "5.3(1)"
            ],
            "regulationRaw": "5.3(1)",
            "guidanceUrl": null,
            "action": "Verify that the correct numbers of fire extinguishers are present",
            "records": "A record of the following: (a) the required extinguishers: (b) confirmation that the extinguishers are in place by marking up the plan, making a note, or similar: (c) the test dates of all required extinguishers",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "5.4(1)"
            ],
            "regulationRaw": "5.4(1)",
            "guidanceUrl": null,
            "action": "Verify that the fire extinguishers are clearly visible and readily accessible in an emergency",
            "records": "A record of proximity, visibility, and accessibility of fire extinguishers to the hazardous substance location",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "5.5"
            ],
            "regulationRaw": "5.5",
            "guidanceUrl": null,
            "action": "Verify the capability of the fire extinguishers",
            "records": "A record of the ratings of sample extinguishers or hose diameter of a hydrant system",
            "evidenceRequired": true
          }
        ]
      },
      {
        "ordinal": 6,
        "number": "6",
        "title": "Emergency response plans (ERP)",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [
              "5.6(1)"
            ],
            "regulationRaw": "5.6(1)",
            "guidanceUrl": null,
            "action": "Determine whether an ERP is required",
            "records": "A record of the quantities present, as compared to the threshold quantities",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "5.7(2)"
            ],
            "regulationRaw": "5.7(2)",
            "guidanceUrl": null,
            "action": "Verify that the ERP describes all emergencies that are reasonably foreseeable",
            "records": "A copy of the ERP or sections of it",
            "evidenceRequired": true
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "5.7(3)(a)"
            ],
            "regulationRaw": "5.7(3)(a)",
            "guidanceUrl": null,
            "action": "Verify that the ERP describes the actions to be taken",
            "records": "A copy of the ERP, sections of it, or a reference to it",
            "evidenceRequired": true
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "5.7(3)(b)"
            ],
            "regulationRaw": "5.7(3)(b)",
            "guidanceUrl": null,
            "action": "Verify that the ERP identifies each person with responsibility and gives the required information",
            "records": "A copy of the ERP, sections of it, or a reference to it",
            "evidenceRequired": true
          },
          {
            "ordinal": 5,
            "number": "5",
            "regulationRefs": [
              "5.7(3)(c)"
            ],
            "regulationRaw": "5.7(3)(c)",
            "guidanceUrl": null,
            "action": "Verify that the ERP specifies the prescribed actions",
            "records": "A copy of the ERP, sections of it, or a reference to it",
            "evidenceRequired": true
          },
          {
            "ordinal": 6,
            "number": "6",
            "regulationRefs": [
              "5.7(3)(d)"
            ],
            "regulationRaw": "5.7(3)(d)",
            "guidanceUrl": null,
            "action": "Verify that the ERP provides an inventory and compliant site plan",
            "records": "A copy of the ERP, sections of it, or a reference to it",
            "evidenceRequired": true
          },
          {
            "ordinal": 7,
            "number": "7",
            "regulationRefs": [
              "5.7(4)"
            ],
            "regulationRaw": "5.7(4)",
            "guidanceUrl": null,
            "action": "Verify that the ERP— (a) specifies the required extra information for emergencies involving a fire; and (b) provides for retention of liquid or liquid oxidising substance or organic peroxide present",
            "records": "A copy of the ERP, sections of it, or a reference to it",
            "evidenceRequired": true
          },
          {
            "ordinal": 8,
            "number": "8",
            "regulationRefs": [
              "5.8"
            ],
            "regulationRaw": "5.8",
            "guidanceUrl": null,
            "action": "The ERP is implemented in the event of an emergency",
            "records": "A record of the implementation of it for events during the previous 12 months (if applicable)",
            "evidenceRequired": false
          },
          {
            "ordinal": 9,
            "number": "9",
            "regulationRefs": [
              "5.9"
            ],
            "regulationRaw": "5.9",
            "guidanceUrl": null,
            "action": "Verify that all equipment, materials, and responsible people are available within the times specified in the ERP",
            "records": "A note of the sampling or a record of the tests carried out",
            "evidenceRequired": false
          },
          {
            "ordinal": 10,
            "number": "10",
            "regulationRefs": [
              "5.10"
            ],
            "regulationRaw": "5.10",
            "guidanceUrl": null,
            "action": "Verify that the PCBU is able to confirm the plan is available to every person responsible for executing any part of the plan and emergency service providers identified in the plan",
            "records": "A note recording how the plan has been made available A reference to its location",
            "evidenceRequired": false
          },
          {
            "ordinal": 11,
            "number": "11",
            "regulationRefs": [
              "5.11"
            ],
            "regulationRaw": "5.11",
            "guidanceUrl": null,
            "action": "Verify that if Fire and Emergency New Zealand (FENZ) has been given the opportunity to review the ERP, any recommendations have been given consideration by the PCBU",
            "records": "A record of advice to FENZ and a note of any recommendations from FENZ",
            "evidenceRequired": false
          },
          {
            "ordinal": 12,
            "number": "12",
            "regulationRefs": [
              "5.12"
            ],
            "regulationRaw": "5.12",
            "guidanceUrl": null,
            "action": "Verify the ERP has been tested, that new persons are competent, that new procedures are workable, and that records of the tests are held",
            "records": "A reference to the tests and actions taken A record of the PCBU records",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 7,
        "number": "7",
        "title": "Secondary containment",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_6_8": [
                "13.30"
              ],
              "class_2_3": [
                "10.34(1)(h)"
              ],
              "class_5_1": [
                "12.13"
              ],
              "class_3_2_4": [
                "13.3"
              ]
            },
            "regulationRaw": "13.30",
            "guidanceUrl": null,
            "action": "Determine whether secondary containment is required",
            "records": "A record of— (a) the quantities present as compared to the threshold quantities; and (b) the minimum time periods the substances are present",
            "evidenceRequired": false
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [
              "10.31",
              "10.32",
              "10.33"
            ],
            "regulationRefsByClass": {
              "class_6_8": [
                "10.31",
                "10.32",
                "10.33",
                "12.14",
                "12.15",
                "12.16",
                "12.39",
                "12.40",
                "12.41",
                "13.31",
                "13.32",
                "13.33",
                "17.100",
                "17.101"
              ],
              "class_2_3": [
                "10.31",
                "10.32",
                "10.33"
              ],
              "class_5_1": [
                "10.31",
                "10.32",
                "10.33",
                "12.14",
                "12.15",
                "12.16",
                "12.39",
                "12.40",
                "12.41",
                "13.31",
                "13.32",
                "13.33",
                "17.100",
                "17.101"
              ],
              "class_3_2_4": [
                "10.31",
                "10.32",
                "10.33"
              ]
            },
            "regulationRaw": "10.31 10.32 10.33 12.14 12.15 12.16 12.39 12.40 12.41 13.31 13.32 13.33 17.100 17.101",
            "guidanceUrl": null,
            "action": "Verify that— (a) the capacity of the secondary containment system is at least as great as the prescribed minimum; and (b) the capacity of the secondary containment system for stationary tanks and process containers is based on the water capacity of the tank or process container; and (c) the secondary containment will contain the substance without leakage and will enable recovery of the substance; and (d) there are controls to prevent contamination by incompatible substances or material For class 6 and 8 substances, verify that there are controls to prevent people from being directly exposed to any toxic or biological corrosive substances contained in the secondary containment system",
            "records": "A record of— (a) the maximum pooling capacity; and (b) the prescribed capacity of the secondary containment; and (c) the actual capacity of the secondary containment; and (d) the nature of the construction; and (e) the impervious nature of the secondary containment system, including tests and inspections undertaken on it; and (f) the process to recover the substances; and (g) for class 3, 4, or 5 substances, controls that prevent ignition; and (h) for toxic or biological corrosive substances, controls that prevent people from being directly exposed e.g. signage, site induction instructions; and (i) controls that prevent the substance from being contaminated with incompatible substances",
            "evidenceRequired": false
          },
          {
            "ordinal": 3,
            "number": "3",
            "regulationRefs": [
              "10.30"
            ],
            "regulationRefsByClass": {
              "class_6_8": [
                "10.30",
                "12.13",
                "12.38",
                "13.30"
              ],
              "class_2_3": [
                "10.30"
              ],
              "class_5_1": [
                "10.30",
                "12.13",
                "12.38",
                "13.30"
              ],
              "class_3_2_4": [
                "10.30"
              ]
            },
            "regulationRaw": "10.30 12.13 12.38 13.30",
            "guidanceUrl": null,
            "action": "If containers of different capacities are held at the place, verify that the secondary containment system has a capacity of at least the sum of each individual container category",
            "records": "A record to confirm that either— (a) containers of different sizes are not held at one place; or (b) if they are held, the secondary containment capacity is at least the sum of each individual container capacity",
            "evidenceRequired": false
          },
          {
            "ordinal": 4,
            "number": "4",
            "regulationRefs": [
              "10.30"
            ],
            "regulationRefsByClass": {
              "class_6_8": [
                "10.30",
                "12.13",
                "12.38",
                "13.30"
              ],
              "class_2_3": [
                "10.30"
              ],
              "class_5_1": [
                "10.30",
                "12.13",
                "12.38",
                "13.30"
              ],
              "class_3_2_4": [
                "10.30"
              ]
            },
            "regulationRaw": "10.30 12.13 12.38 13.30",
            "guidanceUrl": null,
            "action": "Verify that the secondary containment is able to contain the leaked hazardous substance",
            "records": "A record of one of the results of the verification. This can include: (a) for an above ground tank with integral secondary containment, no evidence of leakage into or from the interstitial space: (b) for a below ground tank with secondary containment, no evidence of leakage into or from the interstitial space: (c) for a below ground tank, no evidence of losses from the stock reconciliation records: (d) for a single skin above ground tank with a capacity of 250,000 L or greater, evidence of flood test: (e) for a single skin above ground tank with a capacity of up to 250,000 L, either the results of a technical inspection or a flood test: (f) the distance between the tank and the inside of the bund wall, including whether the distance is sufficient to enable leaks to fall inside the bund",
            "evidenceRequired": false
          },
          {
            "ordinal": 5,
            "number": "6",
            "regulationRefs": [
              "17.102(4)",
              "17.102(5)"
            ],
            "regulationRaw": "17.102(4) 17.102(5)",
            "guidanceUrl": null,
            "action": "Verify that the aggregate capacity of any group of stationary tanks does not exceed 25,000,000 L unless a greater amount is approved by WorkSafe",
            "records": "A record of the quantity in each group of tanks and a reference to any approval by WorkSafe",
            "evidenceRequired": false
          },
          {
            "ordinal": 6,
            "number": "7",
            "regulationRefs": [
              "17.102(6)",
              "17.102(7)"
            ],
            "regulationRaw": "17.102(6) 17.102(7)",
            "guidanceUrl": null,
            "action": "Verify that any intermediate secondary containment system is compliant",
            "records": "A record of the details of the secondary containment system",
            "evidenceRequired": false
          }
        ]
      },
      {
        "ordinal": 8,
        "number": "8",
        "title": "Site Plan",
        "items": [
          {
            "ordinal": 1,
            "number": "1",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_6_8": [
                "13.34(5)(b)"
              ],
              "class_2_3": [
                "10.26(4)(b)"
              ],
              "class_5_1": [
                "13.34(5)(b)"
              ],
              "class_3_2_4": [
                "10.26(4)(b)"
              ]
            },
            "regulationRaw": "13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Verify that the site plan— (a) is of the relevant place and is specific to that place; and (b) is accurate and includes all prescribed information",
            "records": "A copy of the site plan, including: (a) the dimensions in relation to the site boundary: (b) a north point accurately orientated: (c) hazardous substance locations: (d) hazardous areas: (e) separation distances from protected places and public places, if prescribed: (f) relevant controlled zone distances",
            "evidenceRequired": true
          },
          {
            "ordinal": 2,
            "number": "2",
            "regulationRefs": [],
            "regulationRefsByClass": {
              "class_6_8": [
                "13.34(5)(b)"
              ],
              "class_2_3": [
                "10.26(4)(b)"
              ],
              "class_5_1": [
                "13.34(5)(b)"
              ],
              "class_3_2_4": [
                "10.26(4)(b)"
              ]
            },
            "regulationRaw": "13.34(5)(b)",
            "guidanceUrl": null,
            "action": "Verify that the site plan has sufficient detail to determine its purpose",
            "records": "A copy of the site plan, including: (a) the scale that enables the plan to meet its purpose: (b) where relevant, elevation drawings: (c) where relevant, a legend or key that defines colours, shaded areas, symbols, abbreviations, etc.: (d) if relevant, and the scale and complexity of the workplace so demand, separate drawings provided to meet the purpose",
            "evidenceRequired": true
          }
        ]
      }
    ]
  }
] as const;

export const TEMPLATES_BY_CODE: Readonly<Record<string, ChecksheetTemplate>> =
  Object.fromEntries(CHECKSHEET_TEMPLATES.map((t) => [t.code, t]));

/**
 * Regulation references for an item, applying the class overlay when the
 * applicable regulations are class-scoped.
 */
export function regulationRefsFor(item: ChecksheetItem, classKey?: string): readonly string[] {
  if (classKey && item.regulationRefsByClass?.[classKey]) return item.regulationRefsByClass[classKey];
  return item.regulationRefs;
}
