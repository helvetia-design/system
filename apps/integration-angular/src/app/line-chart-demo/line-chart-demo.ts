import { Component, signal } from '@angular/core'
import { DsLineChart } from '@helvetia-design/angular'

@Component({
  selector: 'app-line-chart-demo',
  imports: [DsLineChart],
  templateUrl: './line-chart-demo.html',
})
export class LineChartDemo {
  protected readonly selection = signal('none')

  protected readonly data = [
    {
      name: 'Revenue',
      series: [
        { name: 1, value: 120 },
        { name: 2, value: 180 },
        { name: 3, value: 150 },
      ],
    },
    {
      name: 'Costs',
      series: [
        { name: 1, value: 90 },
        { name: 2, value: 110 },
        { name: 3, value: 100 },
      ],
    },
  ]
}
