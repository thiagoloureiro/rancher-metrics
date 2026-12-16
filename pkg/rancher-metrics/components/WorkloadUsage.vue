<script lang="ts">
import { defineComponent } from 'vue';
import UsageChart from './UsageChart.vue';
import UsageMeter from './UsageMeter.vue';
import workloadUsageState from './workload-usage-state';
import { setMinutes } from '../services/connection-settings';
import {
  formatBytesPair,
  formatCpuPair,
  formatTimestamp,
  stateTone,
  TIME_RANGES,
} from '../services/metrics';

export default defineComponent({
  name: 'WorkloadUsage',

  components: { UsageChart, UsageMeter },

  mixins: [workloadUsageState],

  computed: {
    ranges() {
      return TIME_RANGES;
    },
  },

  methods: {
    formatTimestamp,
    formatCpuPair,
    formatBytesPair,
    stateTone,

    changeMinutes(event: Event) {
      setMinutes(this.clusterId, Number((event.target as HTMLSelectElement).value));
    },
  },
});
</script>

<template>
  <div class="metrics-workload">
    <section
      v-if="pending"
      class="metrics-empty"
    >
      <p>Loading settings…</p>
    </section>

    <section
      v-else-if="!configured"
      class="metrics-empty"
    >
      <p v-if="settingsError">
        {{ settingsError }}
      </p>
      <p v-else>
        Add the AlertHawk URL and an API key in Settings. Everyone on this cluster shares that connection.
      </p>
      <router-link
        class="metrics-button"
        :to="settingsTo"
      >
        Open settings
      </router-link>
    </section>

    <template v-else>
      <div class="metrics-workload-head">
        <p class="metrics-muted">
          CPU and memory from AlertHawk for this workload and its pods.
        </p>
        <div class="metrics-header-actions">
          <label>
            <span class="metrics-muted">Range</span>
            <select
              class="metrics-select"
              :value="minutes"
              @change="changeMinutes"
            >
              <option
                v-for="range in ranges"
                :key="range.minutes"
                :value="range.minutes"
              >
                {{ range.label }}
              </option>
            </select>
          </label>
          <button
            type="button"
            class="metrics-button"
            :disabled="loading || refreshing"
            @click="load(true)"
          >
            {{ refreshing ? 'Refreshing…' : 'Refresh' }}
          </button>
        </div>
      </div>

      <p
        v-if="loading"
        class="metrics-muted"
      >
        Loading metrics…
      </p>
      <p
        v-else-if="error"
        class="metrics-error"
      >
        {{ error }}
      </p>
      <p
        v-else-if="!application"
        class="metrics-muted"
      >
        No usage sample for this workload.
      </p>

      <template v-else-if="application">
        <div class="metrics-workload-meters">
          <div>
            <p class="metrics-muted">
              CPU
            </p>
            <UsageMeter
              mode="cpu"
              :used="application.cpuUsageCores"
              :capacity="application.cpuLimitCores"
            />
          </div>
          <div>
            <p class="metrics-muted">
              Memory
            </p>
            <UsageMeter
              :used="application.memoryUsageBytes"
              :capacity="application.memoryLimitBytes"
            />
          </div>
        </div>

        <p class="metrics-muted">
          {{ application.runningPods }}/{{ application.pods.length }} pods running
          · {{ application.restarts }} restarts
          · updated {{ formatTimestamp(application.updatedAt) }}
        </p>

        <div class="metrics-detail-grid">
          <UsageChart
            label="CPU"
            mode="cpu"
            :points="application.cpuSeries"
            :capacity="application.cpuLimitCores"
            capacity-label="Limit"
          />
          <UsageChart
            label="Memory"
            mode="bytes"
            :points="application.memorySeries"
            :capacity="application.memoryLimitBytes"
            capacity-label="Limit"
          />
        </div>

        <table class="metrics-table">
          <thead>
            <tr>
              <th>Pod</th>
              <th>State</th>
              <th>Node</th>
              <th>CPU</th>
              <th>Memory</th>
              <th>Restarts</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="pod in application.pods"
              :key="pod.name"
            >
              <td>
                <div>{{ pod.name }}</div>
                <div
                  v-for="container in pod.containers"
                  :key="container.name"
                  class="metrics-muted"
                >
                  {{ container.name }}
                </div>
              </td>
              <td>
                <span :class="['metrics-pill', `is-${ stateTone(pod.state) }`]">
                  {{ pod.state || 'Unknown' }}
                </span>
              </td>
              <td>{{ pod.nodeName || '—' }}</td>
              <td>{{ formatCpuPair(pod.cpuUsageCores, pod.cpuLimitCores) }}</td>
              <td>{{ formatBytesPair(pod.memoryUsageBytes, pod.memoryLimitBytes) }}</td>
              <td>{{ pod.restarts }}</td>
            </tr>
          </tbody>
        </table>
      </template>
    </template>
  </div>
</template>
