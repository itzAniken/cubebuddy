import type { ReactNode } from 'react';
import { TopView, MiniCube, GOALS } from '../ui/pictures';
import { RECIPES, type RecipeId } from '../cube/coach';
import { say } from '../lib/store';

export interface Case { see: string; act: string; recipe?: RecipeId; pic?: ReactNode }
export interface Lesson { name: string; goal: string; done: string; flip?: boolean; note?: string; cases: Case[] }
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
/** The eight lessons, in words that use the learner's own colours. */
export function lessons(): Lesson[] {
  const low = say('D'), high = say('U'), Low = cap(low), High = cap(high);
  return [
    { name: 'Meet your cube', goal: 'Learn the parts of the cube and how to turn them.', done: 'Great job! Now you know your cube.', cases: [] },
    { name: `The ${low} cross`, goal: `Make a ${low} cross on the bottom.`, flip: true, done: `Great job! You have made the ${low} cross!`, note: 'The picture shows the cube upside down, so you can see the cross.',
      cases: [
        { see: 'First, make a daisy', act: `Bring four ${low} edges up around the ${high} centre. ${Low} must face up. It looks like a flower!`, pic: <TopView top=".D.DUD.D." /> },
        { see: 'Then, send the petals down', act: 'Turn the top until the side of a petal matches the centre below it. Turn that side two times. Do this for all four petals.', pic: <TopView top=".D.DUD.D." f=".F." /> },
      ] },
    { name: `The ${low} corners`, goal: `Fill in the four ${low} corners to finish the bottom.`, flip: true, done: `Great job! The whole ${low} side is done!`, note: 'The picture shows the cube upside down.',
      cases: [
        { see: `Find a ${low} corner on top`, act: 'Hold it at the front right, right above its home. Its home is between its two other colours.', pic: <MiniCube state={GOALS[1]} size={110} /> },
        { see: 'Do these 4 moves again and again', act: `Stop when the corner drops in with ${low} facing down.`, recipe: 'corner' },
        { see: `No ${low} corners on top?`, act: 'Hold a wrong corner at the front right. Do the 4 moves once and it pops out.', recipe: 'corner' },
      ] },
    { name: 'The middle layer', goal: 'Put four edges into the middle.', done: 'Great job! Two layers are finished!',
      cases: [
        { see: `Find a top edge with no ${high}`, act: 'Turn the top until its side colour matches the centre in front. Now look at its top colour. Which side has the same centre?', pic: <MiniCube state={GOALS[2]} size={110} /> },
        { see: 'It must go to the right', act: 'Do the right recipe.', recipe: 'right' },
        { see: 'It must go to the left', act: 'Do the left recipe.', recipe: 'left' },
      ] },
    { name: `The ${high} cross`, goal: `Make a ${high} cross on top.`, done: `Great job! You have made the ${high} cross!`,
      cases: [
        { see: 'A dot', act: 'Do the cross recipe. Then look again.', pic: <TopView top="....U...." />, recipe: 'cross' },
        { see: 'A corner shape', act: 'Hold it at the back and left, like this. Do the cross recipe.', pic: <TopView top=".U.UU...." />, recipe: 'cross' },
        { see: 'A line', act: 'Hold it from left to right. Do the cross recipe.', pic: <TopView top="...UUU..." />, recipe: 'cross' },
      ] },
    { name: `The ${high} top`, goal: `Make the whole top ${high}.`, done: `Great job! The whole top is ${high}!`,
      cases: [
        { see: `No ${high} corners`, act: `Turn the cube until the front left corner has ${high} on its left side. Do the fish recipe.`, pic: <TopView top=".U.UUU.U." l="..U" />, recipe: 'face' },
        { see: 'A fish', act: 'Put the nose of the fish at the front left. Do the fish recipe.', pic: <TopView top=".U.UUUUU." />, recipe: 'face' },
        { see: `Two ${high} corners`, act: `Turn the cube until the front left corner has ${high} facing you. Do the fish recipe.`, pic: <TopView top=".UUUUU.UU" f="U.." />, recipe: 'face' },
      ] },
    { name: 'The last corners', goal: 'Put the top corners in the right places.', done: 'Great job! All the corners are home!',
      cases: [
        { see: 'Find the twins', act: 'Twins are two corners on one side with the same colour. Hold them at the back. Do the corner swap recipe.', pic: <TopView top="UUUUUUUUU" b="B.B" />, recipe: 'corners' },
        { see: 'No twins?', act: 'Do the corner swap recipe once from any side. Then look for twins again.', recipe: 'corners' },
        { see: 'Twins on every side', act: 'Turn the top until the corners match the centres.', pic: <TopView top="UUUUUUUUU" b="B.B" l="L.L" r="R.R" f="F.F" /> },
      ] },
    { name: 'Finish the cube', goal: 'Move the last edges and solve the whole cube!', done: 'Amazing! You solved a whole cube!',
      cases: [
        { see: 'One side is finished', act: 'Hold that side at the back. Do the last recipe. Do it one more time if you need to.', pic: <TopView top="UUUUUUUUU" b="BBB" l="L.L" r="R.R" f="F.F" />, recipe: 'edges' },
        { see: 'No side is finished', act: 'Do the last recipe once from any side. Then one side will be finished.', pic: <TopView top="UUUUUUUUU" b="B.B" l="L.L" r="R.R" f="F.F" />, recipe: 'edges' },
      ] },
  ];
}
export const RECIPE_INFO: { id: RecipeId; name: string; what: string; lesson: number }[] = [
  { id: 'corner', name: 'Corner recipe', what: 'Drops a corner into the bottom, or lifts one out.', lesson: 2 },
  { id: 'right', name: 'Right recipe', what: 'Sends the front top edge down to the right.', lesson: 3 },
  { id: 'left', name: 'Left recipe', what: 'Sends the front top edge down to the left.', lesson: 3 },
  { id: 'cross', name: 'Cross recipe', what: 'Flips edges to build the top cross.', lesson: 4 },
  { id: 'face', name: 'Fish recipe', what: 'Twists the corners so the top is one colour.', lesson: 5 },
  { id: 'corners', name: 'Corner swap recipe', what: 'Moves three top corners around. The twins stay together.', lesson: 6 },
  { id: 'edges', name: 'Last recipe', what: 'Moves three top edges around. The back one stays.', lesson: 7 },
];
export const recipeText = (id: RecipeId) => RECIPES[id];
