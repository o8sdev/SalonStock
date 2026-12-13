'use client'
import { FileField } from './table'
import { Upload } from 'lucide-react'
import { useState } from 'react'
import { Button } from './ui/button'
import { FormDialog, Picker, Field, inputError } from './common'
import { available, type Context } from '@/lib/model'
import { parseReceipt } from '@/lib/csv'
export function ImportDialog({ ctx, branchId }: { ctx: Context; branchId: string }) {
  const [branch, set] = useState('')
  const branches = available(ctx)
  return (
    <FormDialog
      onStart={() =>
        set(
          branches.some((b) => b.id === branchId)
            ? branchId
            : branches.length === 1
              ? branches[0].id
              : '',
        )
      }
      confirmation={(data) => {
        const target = branches.find((b) => b.id === data.branch)
        const count = Array.isArray(data.rows) ? data.rows.length : 0
        return (
          '«' + target?.name + '» filialının stokuna ' + count + ' məhsul üzrə mədaxil əlavə edilsin?'
        )
      }}
      title="Stok mədaxillərini idxal et"
      action="import"
      submit="Stoka əlavə et"
      trigger={
        <Button variant="outline">
          <Upload />
          İdxal et
        </Button>
      }
      prepare={async (f) => {
        const file = f.get('csv') as File
        if (!branches.some((b) => b.id === branch)) inputError('Filial seçin.')
        if (!file?.size || file.size > 100000) inputError('Ölçüsü 100 KB-dan kiçik CSV faylı seçin.')
        try {
          return { branch, rows: parseReceipt(await file.text()) }
        } catch (error) {
          inputError(error instanceof Error ? error.message : 'CSV faylının formatı yanlışdır.')
        }
      }}
    >
      <p>
        Hər sətirdə göstərilən miqdar müvafiq məhsulun stokuna <strong>əlavə olunur</strong>. Təsdiqdən
        əvvəl miqdarları yoxlayın. Bir sətirdə belə xəta olsa, heç bir dəyişiklik saxlanılmayacaq.
      </p>
      <Field label="Qəbul edən filial">
        <Picker label="Qəbul edən filial" value={branch} onChange={set} items={branches} />
      </Field>
      <FileField label="Mədaxil faylı (CSV)" required name="csv" accept="text/csv,.csv" />
      <p className="muted">
        Sütun başlıqları <strong>SKU,Miqdar</strong> olmalıdır. Bir faylda ən çox 250 fərqli SKU göstərə
        bilərsiniz.{' '}
        <a
          className="underline text-primary"
          href="data:text/csv;charset=utf-8,SKU%2CMiqdar%0D%0A"
          download="medaxil.csv"
        >
          Şablonu yüklə
        </a>
      </p>
    </FormDialog>
  )
}
