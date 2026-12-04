using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace LuckyWheelSample
{
    public class InfoView : MonoBehaviour
    {
        [SerializeField] private List<WheelSector> _sectors;
        [SerializeField] private Button _mask;

        public event Action<Symbol> OnClickSymbol;

        public void Awake()
        {
            _mask.onClick.AddListener(Hide);
            foreach (var sector in _sectors)
            {
                sector.GetComponent<Button>().onClick.AddListener(() =>
                {
                    OnClickSymbol?.Invoke(sector.Symbol);
                });
            }
        }

        public void Show()
        {
            gameObject.SetActive(true);
        }

        public void Hide()
        {
            gameObject.SetActive(false);
        }
    }
}