const ruleData = document.querySelector('#retention-rule-data');
const categoryInput = document.querySelector('#id_category');
const dateInput = document.querySelector('#id_review_date');
const preview = document.querySelector('#rule-preview');

if (ruleData && categoryInput && dateInput && preview) {
    // Django sends the calculated rule dates so the preview matches what the form saves.
    const rules = JSON.parse(ruleData.textContent);

    function updateRulePreview() {
        const rule = Object.hasOwn(rules, categoryInput.value) ? rules[categoryInput.value] : null;
        if (dateInput.value) {
            preview.textContent = 'Your custom review date will be used.';
        } else if (rule) {
            const duration = rule.months === 1 ? '1 month' : `${rule.months} months`;
            preview.textContent = `Category rule: ${duration} from upload. Review on ${rule.date}.`;
        } else if (categoryInput.value) {
            preview.textContent = 'This category has no retention rule. Enter a review date.';
        } else {
            preview.textContent = 'Choose a category to see its retention rule.';
        }
    }

    categoryInput.addEventListener('change', updateRulePreview);
    dateInput.addEventListener('input', updateRulePreview);
    updateRulePreview();
}
