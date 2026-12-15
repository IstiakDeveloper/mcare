<?php

namespace App\Http\Requests;

use App\Support\FormSchema;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreHealthCampRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->canEnterHealthCamp() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'branch_id' => $this->input('branch_id') ?: null,
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<int, mixed>|string>
     */
    public function rules(): array
    {
        return [
            'activity_date' => ['required', 'date'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'status' => ['nullable', 'in:draft,submitted'],
            'service_data' => ['nullable', 'array'],
            'service_data.*' => ['nullable'],
            'service_data.patients' => ['nullable', 'array'],
            'service_data.patients.*' => ['array'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $schema = FormSchema::forHealthCamp();
            /** @var array<string, mixed> $serviceData */
            $serviceData = $this->input('service_data', []);
            $status = (string) ($this->input('status') ?: 'submitted');

            foreach ($schema['fields'] as $field) {
                if ($field['required'] && blank($serviceData[$field['name']] ?? null)) {
                    $validator->errors()->add('service_data.'.$field['name'], $field['label'].' is required.');
                }

                if ($field['type'] === 'number' && filled($serviceData[$field['name']] ?? null) && ! is_numeric($serviceData[$field['name']])) {
                    $validator->errors()->add('service_data.'.$field['name'], $field['label'].' must be a number.');
                }
            }

            if ($status === 'submitted' && array_key_exists('patients', $serviceData)) {
                $patients = is_array($serviceData['patients']) ? $serviceData['patients'] : [];
                $patientsServed = (int) ($serviceData['patients_served'] ?? 0);

                if (count($patients) === 0 && $patientsServed === 0) {
                    $validator->errors()->add('service_data.patients', 'সাবমিট করার আগে কমপক্ষে ১ জন সেবাগ্রহীতার তথ্য যোগ করুন।');
                }
            }
        });
    }
}
