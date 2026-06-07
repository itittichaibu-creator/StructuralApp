import * as Comlink from 'comlink';
import { calculateLoadTakedown, calculateContinuousMoments } from '../utils/math';

const mathWorker = {
  calculateLoadTakedown: (nodes: any, elements: any, levels: any) => {
    return calculateLoadTakedown(nodes, elements, levels);
  },
  calculateContinuousMoments: (nodes: any, elements: any, takedown: any, selectedIds: any, levels: any) => {
    return calculateContinuousMoments(nodes, elements, takedown, selectedIds, levels);
  }
};

Comlink.expose(mathWorker);
