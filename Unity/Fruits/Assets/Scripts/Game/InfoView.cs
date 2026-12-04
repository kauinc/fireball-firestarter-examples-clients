using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace FruitsSample
{
    public class InfoView : MonoBehaviour
    {
        [SerializeField] private List<SymbolsCombination> _combinations;
        [SerializeField] private Button _mask;

        public event Action<Symbol[]> OnClickCombination;

        public void Awake()
        {
            _mask.onClick.AddListener(Hide);
            foreach (var combination in _combinations)
            {
                combination.Button.onClick.AddListener(() =>
                {
                    OnClickCombination?.Invoke(combination.Symbols);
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