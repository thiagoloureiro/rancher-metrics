<script lang="ts">
import { defineComponent } from 'vue';
import workloadUsageState from './workload-usage-state';
import {
  formatBytesPair,
  formatCpuPair,
  formatTimestamp,
  type PodRollup,
} from '../services/metrics';

const POD_PREVIEW_LIMIT = 5;

type DetailRoute = {
  name?: string;
  params?: Record<string, unknown>;
  query?: Record<string, unknown>;
};

export default defineComponent({
  name: 'WorkloadUsageSummary',

  mixins: [workloadUsageState],

  computed: {
    previewPods(): PodRollup[] {
      return (this.application?.pods || []).slice(0, POD_PREVIEW_LIMIT);
    },

    hiddenPodCount(): number {
      const total = this.application?.pods.length || 0;

      return Math.max(0, total - this.previewPods.length);
    },

    metricsTabTo(): { name?: string; params?: Record<string, unknown>; query?: Record<string, unknown>; hash: string } {
      const route = (this as unknown as { $route: DetailRoute }).$route;

      return {
        name:   route.name,
        params: route.params,
        query:  route.query,
        hash:   '#alerthawk-usage',
      };
    },
  },

  methods: {
    formatTimestamp,
    formatCpuPair,
    formatBytesPair,
  },
});
</script>

<template>
  <section class="metrics-detail-usage">
    <h2>Metrics</h2>

    <p
      v-if="pending"
      class="metrics-muted"
    >
      Loading settings…
    </p>

    <template v-else-if="!configured">
      <p
        v-if="settingsError"
        class="metrics-error-text"
      >
        {{ settingsError }}
      </p>
      <p
        v-else
        class="metrics-muted"
      >
        Add the AlertHawk URL and an API key in Settings to see CPU and memory for this workload.
      </p>
      <router-link
        class="metrics-button"
        :to="settingsTo"
      >
        Open settings
      </router-link>
    </template>

    <template v-else>
      <p
        v-if="loading"
        class="metrics-muted"
      >
        Loading metrics…
      </p>
      <p
        v-else-if="error"
        class="metrics-error-text"
      >
        {{ error }}
      </p>
      <p
        v-else-if="!application"
        class="metrics-muted"
      >
        No usage sample for this workload.
      </p>
      <template v-else>
        <p class="metrics-muted">
          {{ application.runningPods }}/{{ application.pods.length }} pods running
          · {{ application.restarts }} restarts
          · updated {{ formatTimestamp(application.updatedAt) }}
        </p>
        <table class="metrics-table">
          <thead>
            <tr>
              <th>Pod</th>
              <th>CPU</th>
              <th>Memory</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="pod in previewPods"
              :key="pod.name"
            >
              <td>{{ pod.name }}</td>
              <td>{{ formatCpuPair(pod.cpuUsageCores, pod.cpuLimitCores) }}</td>
              <td>{{ formatBytesPair(pod.memoryUsageBytes, pod.memoryLimitBytes) }}</td>
            </tr>
          </tbody>
        </table>
        <p
          v-if="hiddenPodCount"
          class="metrics-detail-more"
        >
          {{ hiddenPodCount }} more
          {{ hiddenPodCount === 1 ? 'pod' : 'pods' }}.
          <router-link :to="metricsTabTo">
            Open Metrics
          </router-link>
        </p>
      </template>
    </template>
  </section>
</template>
