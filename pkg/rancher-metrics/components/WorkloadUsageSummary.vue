<script lang="ts">
import { defineComponent } from 'vue';
import UsageMeter from './UsageMeter.vue';
import workloadUsageState from './workload-usage-state';
import { formatTimestamp } from '../services/metrics';

export default defineComponent({
  name: 'WorkloadUsageSummary',

  components: { UsageMeter },

  mixins: [workloadUsageState],

  methods: { formatTimestamp },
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
      </template>
    </template>
  </section>
</template>
