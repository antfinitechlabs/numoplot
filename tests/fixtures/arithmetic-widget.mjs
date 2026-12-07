export function fixture() {
  return {
    "version": 1,
    "title": "Arithmetic widget",
    "inputs": [
      {
        "id": "hours",
        "defaultValue": 40,
        "min": 0,
        "max": 160
      },
      {
        "id": "rate",
        "defaultValue": 50,
        "min": 0,
        "max": 1000
      }
    ],
    "outputs": [
      {
        "id": "half",
        "expression": {
          "kind": "binary",
          "operator": "/",
          "args": [
            {
              "kind": "ref",
              "id": "monthlyValue"
            },
            {
              "kind": "number",
              "value": 2
            }
          ]
        }
      },
      {
        "id": "monthlyValue",
        "expression": {
          "kind": "binary",
          "operator": "*",
          "args": [
            {
              "kind": "ref",
              "id": "hours"
            },
            {
              "kind": "ref",
              "id": "rate"
            }
          ]
        }
      },
      {
        "id": "double",
        "expression": {
          "kind": "binary",
          "operator": "*",
          "args": [
            {
              "kind": "ref",
              "id": "monthlyValue"
            },
            {
              "kind": "number",
              "value": 2
            }
          ]
        }
      }
    ],
    "components": [
      {
        "id": "result",
        "type": "result",
        "field": "monthlyValue",
        "format": "sgd",
        "label": "result"
      },
      {
        "id": "hoursControl",
        "type": "slider",
        "field": "hours",
        "step": 1,
        "format": "hours",
        "label": "hoursControl"
      },
      {
        "id": "rateControl",
        "type": "number",
        "field": "rate",
        "label": "rateControl"
      },
      {
        "id": "scenarios",
        "type": "comparison",
        "format": "sgd",
        "highlightedId": "current",
        "label": "scenarios",
        "items": [
          {
            "id": "half",
            "label": "Half the hours",
            "field": "half"
          },
          {
            "id": "current",
            "label": "Selected hours",
            "field": "monthlyValue"
          },
          {
            "id": "double",
            "label": "Double the hours",
            "field": "double"
          }
        ]
      }
    ]
  }
}
